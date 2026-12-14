import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from './api';
import type { HistoryPoint, Listing, ListingWatch, ModelWatch, WatchEvent, WatchItem } from './api';
import { analyze } from './market';
import { uid, won, man } from './format';
import { localNotify, registerForPush, type PushResult } from './push';

export interface ModelState {
  at: number;
  median: number;
  min: number;
  count: number;
  rows: Listing[];
  newUrls: string[];
  seen: string[];
}
export interface ListingState {
  at: number;
  price: number;
  status: string;
  history: { t: number; price: number; status: string }[];
}
export interface Settings {
  notify: { newListing: boolean; belowTarget: boolean; belowMarket: boolean; priceChange: boolean; status: boolean };
  region: { id: string; label: string } | null;
}
interface Persisted {
  v: 1;
  deviceId: string;
  models: ModelWatch[];
  listings: ListingWatch[];
  modelState: Record<string, ModelState>;
  listingState: Record<string, ListingState>;
  localHistory: Record<string, HistoryPoint[]>;
  events: WatchEvent[];
  lastSeenEventAt: number;
  settings: Settings;
  lastRefresh: number;
}

const KEY = 'jj_app_state_v1';
const empty = (): Persisted => ({
  v: 1,
  deviceId: 'ios-' + uid() + uid(),
  models: [],
  listings: [],
  modelState: {},
  listingState: {},
  localHistory: {},
  events: [],
  lastSeenEventAt: 0,
  settings: { notify: { newListing: true, belowTarget: true, belowMarket: true, priceChange: true, status: true }, region: null },
  lastRefresh: 0,
});

interface Ctx extends Persisted {
  ready: boolean;
  refreshing: boolean;
  push: PushResult | null;
  unread: number;
  addModel(m: Omit<ModelWatch, 'id' | 'type' | 'createdAt'>, id?: string): string;
  removeModel(id: string): void;
  toggleListing(it: Listing, q?: string): boolean;
  isWatched(url: string): boolean;
  removeListing(id: string): void;
  setListingTarget(id: string, target: number | null): void;
  refreshAll(): Promise<void>;
  refreshModel(id: string): Promise<void>;
  markEventsSeen(): void;
  setSettings(s: Partial<Settings>): void;
  enablePush(): Promise<PushResult>;
  resetAll(): Promise<void>;
  historyFor(id: string): Promise<HistoryPoint[]>;
}

const StoreCtx = createContext<Ctx | null>(null);

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}

function pushPoint(arr: HistoryPoint[] | undefined, p: HistoryPoint): HistoryPoint[] {
  const a = (arr || []).slice();
  const last = a[a.length - 1];
  if (last && p.t - last.t < 30 * 60 * 1000) a[a.length - 1] = p; // 30분 안의 기록은 하나로
  else a.push(p);
  return a.slice(-400);
}

const statusKind = (from: string, to: string): WatchEvent['kind'] | null => {
  if (from === to) return null;
  if (to === '예약중') return 'reserved';
  if (to === '판매완료') return 'sold';
  if (to === '삭제됨') return 'deleted';
  if (to === '판매중' && from !== '확인 불가') return 'relisted';
  return null;
};

export const EVENT_TEXT: Record<WatchEvent['kind'], string> = {
  new_listing: '새 매물',
  below_target: '목표가 이하',
  below_market: '시세보다 쌈',
  price_drop: '가격 내림',
  price_up: '가격 올림',
  reserved: '예약중',
  sold: '판매완료',
  deleted: '글 삭제',
  relisted: '다시 판매중',
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Persisted>(empty);
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [push, setPush] = useState<PushResult | null>(null);
  const ref = useRef(s);
  ref.current = s;

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const j = JSON.parse(raw);
          if (j && j.v === 1) setS({ ...empty(), ...j, settings: { ...empty().settings, ...j.settings, notify: { ...empty().settings.notify, ...(j.settings?.notify || {}) } } });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s, ready]);

  // 추적 목록이 바뀌면 서버와 맞춰요(실패해도 앱은 계속 동작).
  const itemsSig = JSON.stringify([s.models, s.listings.map((l) => [l.id, l.target]), s.settings]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const items: WatchItem[] = [...ref.current.models, ...ref.current.listings];
      api.putItems(ref.current.deviceId, items, { notify: ref.current.settings.notify, region: ref.current.settings.region?.id || null }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [itemsSig, ready]);

  const update = useCallback((fn: (p: Persisted) => Persisted) => setS((p) => { const n = fn(p); ref.current = n; return n; }), []);

  const enablePush = useCallback(async () => {
    const r = await registerForPush();
    setPush(r);
    api.registerDevice(ref.current.deviceId, r.status === 'granted' ? { token: r.token, env: r.env } : null, Platform.OS).catch(() => {});
    return r;
  }, []);

  useEffect(() => {
    if (ready) enablePush();
  }, [ready, enablePush]);

  const addModel: Ctx['addModel'] = (m, id) => {
    const wid = id || 'm_' + uid();
    update((p) => {
      const exists = p.models.find((x) => x.id === wid);
      const nm: ModelWatch = { ...m, type: 'model', id: wid, createdAt: exists?.createdAt || Date.now() };
      const filtersChanged = exists && (exists.q !== nm.q || exists.exact !== nm.exact || exists.loc !== nm.loc || exists.cond !== nm.cond);
      const modelState = { ...p.modelState };
      const localHistory = { ...p.localHistory };
      if (filtersChanged) { delete modelState[wid]; delete localHistory[wid]; }
      return { ...p, models: exists ? p.models.map((x) => (x.id === wid ? nm : x)) : [nm, ...p.models], modelState, localHistory };
    });
    return wid;
  };

  const removeModel = (id: string) =>
    update((p) => {
      const modelState = { ...p.modelState }; delete modelState[id];
      const localHistory = { ...p.localHistory }; delete localHistory[id];
      return { ...p, models: p.models.filter((x) => x.id !== id), modelState, localHistory };
    });

  const isWatched = (url: string) => s.listings.some((l) => l.url === url);

  const toggleListing = (it: Listing, q?: string) => {
    const ex = ref.current.listings.find((l) => l.url === it.url);
    if (ex) { removeListing(ex.id); return false; }
    const id = 'l_' + uid();
    const lw: ListingWatch = { type: 'listing', id, url: it.url, site: it.site, title: it.title, image: it.image, price: it.price, status: it.status || '판매중', q, addedAt: Date.now() };
    update((p) => ({
      ...p,
      listings: [lw, ...p.listings],
      listingState: { ...p.listingState, [id]: { at: Date.now(), price: it.price, status: lw.status, history: [{ t: Date.now(), price: it.price, status: lw.status }] } },
    }));
    return true;
  };

  const removeListing = (id: string) =>
    update((p) => {
      const listingState = { ...p.listingState }; delete listingState[id];
      return { ...p, listings: p.listings.filter((x) => x.id !== id), listingState };
    });

  const setListingTarget = (id: string, target: number | null) =>
    update((p) => ({ ...p, listings: p.listings.map((l) => (l.id === id ? { ...l, target } : l)) }));

  /** 관심 물건 한 개를 실시간 검색으로 갱신하고 새 매물·싼 매물을 찾아요. */
  const checkModel = async (m: ModelWatch, p: Persisted, events: WatchEvent[]) => {
    const res = await api.search(m.q, m.loc);
    const a = analyze(res.items, m.q, { exact: m.exact, cond: m.cond, localOnly: !!m.loc && !!res.loc });
    const prev = p.modelState[m.id];
    const seen = new Set(prev?.seen || []);
    const fresh = prev ? a.rows.filter((r) => !seen.has(r.url)) : [];
    const now = Date.now();
    let newCount = 0;
    for (const r of fresh) {
      if (m.target && r.price <= m.target) {
        events.push({ id: uid(), at: now, kind: 'below_target', watchId: m.id, title: m.q, price: r.price, prev: m.target, url: r.url, site: r.site });
      } else if (m.dropPct && a.median && r.price <= a.median * (1 - m.dropPct / 100)) {
        events.push({ id: uid(), at: now, kind: 'below_market', watchId: m.id, title: m.q, price: r.price, prev: a.median, url: r.url, site: r.site });
      } else newCount++;
    }
    if (newCount) events.push({ id: uid(), at: now, kind: 'new_listing', watchId: m.id, title: m.q, price: fresh[0]?.price, prev: newCount });
    const rowUrls = new Set(a.rows.map((r) => r.url));
    const newUrls = [...(prev?.newUrls || []).filter((u) => rowUrls.has(u)), ...fresh.map((r) => r.url)];
    const allSeen = [...seen, ...a.rows.map((r) => r.url)];
    p.modelState = { ...p.modelState, [m.id]: { at: now, median: a.median, min: a.min, count: a.count, rows: a.rows.slice(0, 40), newUrls, seen: Array.from(new Set(allSeen)).slice(-600) } };
    if (a.count) p.localHistory = { ...p.localHistory, [m.id]: pushPoint(p.localHistory[m.id], { t: now, median: a.median, min: a.min, count: a.count }) };
    return res;
  };

  const applyListing = (l: ListingWatch, p: Persisted, cur: { price?: number; status?: string }, events: WatchEvent[]) => {
    const prev = p.listingState[l.id] || { at: l.addedAt, price: l.price, status: l.status, history: [{ t: l.addedAt, price: l.price, status: l.status }] };
    const now = Date.now();
    const price = cur.price && cur.price > 0 ? cur.price : prev.price;
    const status = cur.status || prev.status;
    if (price < prev.price) events.push({ id: uid(), at: now, kind: l.target && price <= l.target ? 'below_target' : 'price_drop', watchId: l.id, title: l.title, price, prev: prev.price, url: l.url, site: l.site });
    else if (price > prev.price) events.push({ id: uid(), at: now, kind: 'price_up', watchId: l.id, title: l.title, price, prev: prev.price, url: l.url, site: l.site });
    const k = statusKind(prev.status, status);
    if (k) events.push({ id: uid(), at: now, kind: k, watchId: l.id, title: l.title, price, url: l.url, site: l.site });
    const changed = price !== prev.price || status !== prev.status;
    p.listingState = { ...p.listingState, [l.id]: { at: now, price, status, history: changed ? [...prev.history, { t: now, price, status }].slice(-100) : prev.history } };
  };

  const notifyEvents = async (evs: WatchEvent[], st: Settings) => {
    const allow = (k: WatchEvent['kind']) =>
      k === 'new_listing' ? st.notify.newListing
        : k === 'below_target' ? st.notify.belowTarget
        : k === 'below_market' ? st.notify.belowMarket
        : k === 'price_drop' || k === 'price_up' ? st.notify.priceChange
        : st.notify.status;
    for (const e of evs.filter((e) => allow(e.kind)).slice(0, 5)) await localNotify(eventTitle(e), eventBody(e), { watchId: e.watchId, url: e.url || null });
  };

  const runRefresh = async (only?: string) => {
    const base = ref.current;
    const p: Persisted = { ...base };
    const events: WatchEvent[] = [];
    let server: api.ServerWatchState[] = [];
    if (!only) { try { server = await api.getItems(base.deviceId, true); } catch {} }
    const sv = new Map(server.map((x) => [x.id, x]));

    // 서버가 보낸 이벤트(백그라운드에서 찾은 변화)를 먼저 합쳐요.
    for (const x of server) for (const e of x.events || []) {
      if (!e.kind) continue;
      events.push({ id: e.id || uid(), at: typeof e.at === 'number' ? e.at : Date.now(), kind: e.kind, watchId: x.id, title: e.title || '', price: e.price, prev: e.prev, url: e.url, site: e.site });
    }
    for (const x of server) if (x.type === 'model' && x.history?.length) p.localHistory = { ...p.localHistory, [x.id]: x.history };

    const models = base.models.filter((m) => !only || m.id === only);
    const searched = new Map<string, Listing[]>();
    for (const m of models) {
      try { const res = await checkModel(m, p, events); if (!m.loc) searched.set(m.q, res.items); } catch {}
    }
    if (!only) {
      for (const l of base.listings) {
        const st = sv.get(l.id)?.current;
        if (st && (st.price || st.status)) { applyListing(l, p, st, events); continue; }
        // 서버 상태가 없으면 같은 검색어로 다시 찾아봐요(못 찾으면 '확인 불가', 삭제로 단정하지 않아요).
        const q = l.q || l.title.slice(0, 30);
        try {
          let items = searched.get(q);
          if (!items) { items = (await api.search(q)).items; searched.set(q, items); }
          const hit = items.find((i) => i.url === l.url);
          applyListing(l, p, hit ? { price: hit.price, status: hit.status || '판매중' } : { status: p.listingState[l.id]?.status === '판매중' ? '확인 불가' : undefined }, events);
        } catch {}
      }
    }
    const seenIds = new Set(base.events.map((e) => e.id));
    const fresh = events.filter((e) => !seenIds.has(e.id));
    p.events = [...fresh.sort((a, b) => b.at - a.at), ...base.events].slice(0, 300);
    if (!only) p.lastRefresh = Date.now();
    // 갱신 중에 사용자가 바꾼 목록은 보존해요.
    update((cur) => ({ ...cur, modelState: { ...cur.modelState, ...p.modelState }, listingState: { ...cur.listingState, ...p.listingState }, localHistory: { ...cur.localHistory, ...p.localHistory }, events: p.events, lastRefresh: p.lastRefresh }));
    await notifyEvents(fresh, base.settings);
  };

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try { await runRefresh(); } finally { setRefreshing(false); }
  }, []);

  const refreshModel = useCallback(async (id: string) => {
    setRefreshing(true);
    try { await runRefresh(id); } finally { setRefreshing(false); }
  }, []);

  const historyFor = useCallback(async (id: string) => {
    const m = ref.current.models.find((x) => x.id === id);
    const local = ref.current.localHistory[id] || [];
    if (!m) return local;
    try {
      const pts = await api.getHistory(m.q, api.filtersOf(m));
      if (pts.length) {
        // 서버 기록 + 서버 마지막 이후의 앱 기록
        const lastT = pts[pts.length - 1].t;
        return [...pts, ...local.filter((x) => x.t > lastT)];
      }
    } catch {}
    return local;
  }, []);

  const value: Ctx = {
    ...s,
    ready,
    refreshing,
    push,
    unread: s.events.filter((e) => e.at > s.lastSeenEventAt).length,
    addModel,
    removeModel,
    toggleListing,
    isWatched,
    removeListing,
    setListingTarget,
    refreshAll,
    refreshModel,
    markEventsSeen: () => update((p) => ({ ...p, lastSeenEventAt: Date.now() })),
    setSettings: (x) => update((p) => ({ ...p, settings: { ...p.settings, ...x } })),
    enablePush,
    resetAll: async () => {
      try { await api.unregisterDevice(ref.current.deviceId); } catch {}
      const n = empty();
      update(() => n);
    },
    historyFor,
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function eventTitle(e: WatchEvent): string {
  switch (e.kind) {
    case 'below_target': return '🎯 목표가 이하 매물: ' + e.title;
    case 'below_market': return '💙 시세보다 싼 매물: ' + e.title;
    case 'new_listing': return '🆕 새 매물: ' + e.title;
    case 'price_drop': return '⬇️ 찜한 매물 가격 내림';
    case 'price_up': return '⬆️ 찜한 매물 가격 올림';
    case 'reserved': return '⏳ 찜한 매물이 예약중이에요';
    case 'sold': return '✅ 찜한 매물이 팔렸어요';
    case 'deleted': return '🗑️ 찜한 매물 글이 지워졌어요';
    case 'relisted': return '🔁 찜한 매물이 다시 판매중이에요';
  }
}

export function eventBody(e: WatchEvent): string {
  switch (e.kind) {
    case 'below_target': return won(e.price) + ' (목표 ' + won(e.prev) + ')' + (e.site ? ' · ' + e.site : '');
    case 'below_market': return won(e.price) + ' · 시세 ' + man(e.prev) + '원보다 ' + Math.round((1 - (e.price || 0) / (e.prev || 1)) * 100) + '% 싸요';
    case 'new_listing': return (e.prev || 1) + '건 새로 올라왔어요' + (e.price ? ' · 최저 ' + won(e.price) : '');
    case 'price_drop':
    case 'price_up': return e.title + ' · ' + won(e.prev) + ' → ' + won(e.price);
    default: return e.title;
  }
}
