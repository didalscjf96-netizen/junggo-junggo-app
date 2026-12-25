/**
 * 중고중고 API 클라이언트 — 서버와 주고받는 모든 요청은 이 파일에만 있어요.
 * 찜/추적(watch) API는 /workspace/used-danawa/API_WATCH.md 계약을 따르고,
 * 문서가 바뀌면 이 파일만 고치면 돼요.
 */
import { Platform } from 'react-native';

export const SITE = 'https://junggo-junggo.vercel.app';
/** 웹 미리보기는 같은 출처(프록시)로, 앱은 사이트 주소로 요청해요. */
export const BASE = Platform.OS === 'web' ? '' : SITE;
export const BUNDLE_ID = 'com.junggojunggo.app';
export const PRIVACY_URL = SITE + '/privacy';
export const TERMS_URL = SITE + '/terms';

export type Condition = '전체' | '미개봉·새상품' | 'S급·거의새것' | '일반';
export type ListingStatus = '판매중' | '예약중' | '판매완료' | '삭제됨' | '확인 불가';

export interface Listing {
  site: string;
  title: string;
  price: number;
  status: string;
  image: string | null;
  posted: number | null;
  posted_rel: string;
  url: string;
  region?: string;
  /** 지역 검색 시: 1 = 내 지역, 0 = 다른 지역, null = 지역 정보 없음 */
  rg?: 0 | 1 | null;
  near?: boolean;
  broken?: boolean;
}

export interface SearchSource { name: string; ok: boolean; count: number; ms: number; raw?: number; error?: string }
export interface SearchLoc { id: string; label: string; in?: number; out?: number; unknown?: number; link?: string }
export interface SearchResponse {
  q: string;
  raw: string;
  fetchedAt: number;
  sources: SearchSource[];
  items: Listing[];
  dg: { live?: boolean; count?: number; checked_at?: string; regional?: boolean; error?: string | null } | null;
  loc: SearchLoc | null;
  cached: boolean;
}

async function req<T>(path: string, init: RequestInit = {}, timeoutMs = 25000): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, {
      ...init,
      signal: ctl.signal,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) },
    });
    const text = await r.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!r.ok) throw new ApiError(r.status, (data && data.error) || 'HTTP ' + r.status);
    return data as T;
  } catch (e: any) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, e?.name === 'AbortError' ? '응답이 늦어요' : '네트워크 오류');
  } finally {
    clearTimeout(t);
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** GET /api/search?q=&loc= — 번개장터·중고나라·당근 실시간 검색 */
export function search(q: string, loc?: string | null): Promise<SearchResponse> {
  return req<SearchResponse>('/api/search?q=' + encodeURIComponent(q) + (loc ? '&loc=' + encodeURIComponent(loc) : ''), {}, 30000);
}

/* ---------- 매물 상세 ---------- */
export interface ItemDetail {
  ok: boolean;
  partial?: boolean;
  source: string;
  images: string[];
  description: string;
  condition: string;
  tradeMethod: string;
  shippingFee: string;
  location: string;
  sellerName: string;
  views: number | null;
  likes: number | null;
  tags: string[];
  postedAt: string | number | null;
  cached?: boolean;
}

const ITEM_DETAIL_CACHE = new Map<string, ItemDetail>();

function sourceKeyOf(site: string): string {
  if (site === '번개장터') return 'bunjang';
  if (site === '중고나라') return 'joongna';
  if (site === '당근') return 'daangn';
  return '';
}

/** GET /api/item?url=&source= — 매물 다중 사진·판매자 본문·상세 메타데이터 조회 */
export async function fetchItemDetail(url: string, site: string): Promise<ItemDetail | null> {
  const sk = sourceKeyOf(site);
  if (!url || !sk) return null;
  const hit = ITEM_DETAIL_CACHE.get(url);
  if (hit) return hit;
  try {
    const d = await req<ItemDetail>(
      '/api/item?url=' + encodeURIComponent(url) + '&source=' + encodeURIComponent(sk),
      {},
      12000,
    );
    if (d && d.ok) {
      if (!d.partial) ITEM_DETAIL_CACHE.set(url, d);
      return d;
    }
    return null;
  } catch {
    return null;
  }
}

/* ---------- 지역 ---------- */
export interface RegionOption { v: string; label: string; full: string; lv: 0 | 1 | 2 }
let regionCache: RegionOption[] | null = null;
/** GET /data/regions.json — {v, s:[[id,name,short,[[gid,gname,[[did,dname]]]]]]} */
export async function regions(): Promise<RegionOption[]> {
  if (regionCache) return regionCache;
  const j = await req<{ s: [number, string, string, [number, string, [number, string][]][]][] }>('/data/regions.json');
  const out: RegionOption[] = [];
  for (const [sid, sname, short, gus] of j.s) {
    out.push({ v: 's' + sid, label: short, full: sname, lv: 0 });
    for (const [gid, gname, dongs] of gus) {
      const gl = gname === sname ? short : short + ' ' + gname;
      if (gname !== sname) out.push({ v: 'g' + gid, label: gl, full: sname + ' ' + gname, lv: 1 });
      for (const [did, dname] of dongs) out.push({ v: 'd' + did, label: gl + ' ' + dname, full: sname + ' ' + gname + ' ' + dname, lv: 2 });
    }
  }
  regionCache = out;
  return out;
}

/* ---------- 추적(watch) API ---------- */
export interface ModelWatch {
  type: 'model';
  id: string;
  q: string;
  exact: boolean;
  loc?: string | null;
  locLabel?: string | null;
  cond: Condition;
  /** 이 가격 이하 매물이 뜨면 알림 */
  target?: number | null;
  /** 시세(중앙값)보다 N% 이상 싸면 알림 (0 = 끔) */
  dropPct: number;
  /** 이 항목 알림 일시정지 */
  paused?: boolean;
  createdAt: number;
}

export interface ListingWatch {
  type: 'listing';
  id: string;
  url: string;
  site: string;
  title: string;
  image: string | null;
  /** 찜했을 때 가격 */
  price: number;
  status: string;
  q?: string;
  /** 이 가격 이하로 내려가면 알림 */
  target?: number | null;
  /** 목표가 (서버는 target·targetPrice 둘 다 받아요) */
  targetPrice?: number | null;
  /** 이 항목 알림 일시정지 */
  paused?: boolean;
  addedAt: number;
}

export type WatchItem = ModelWatch | ListingWatch;

export type WatchEventKind =
  | 'new_listing' | 'below_target' | 'below_market'
  | 'price_drop' | 'price_up' | 'reserved' | 'sold' | 'deleted' | 'relisted'
  /** 이 매물 추적: 추적 중인 매물 가격이 목표가 이하로 내려감 */
  | 'listing_below_target';

export interface WatchEvent {
  id: string;
  at: number;
  kind: WatchEventKind;
  watchId: string;
  title: string;
  price?: number;
  prev?: number;
  url?: string;
  site?: string;
  /** 목표가 (listing_below_target · 모델 below_target) */
  target?: number;
  targetPrice?: number;
  label?: string;
}

/** 이 매물 추적의 가격·상태 기록 한 점 */
export interface ListingHistoryPoint { t: number; price: number; status: string }

export interface HistoryPoint { t: number; median: number; min: number; count: number }

/** 서버가 돌려주는 항목별 최신 상태 (필드가 없으면 앱이 직접 계산해요) */
export interface ServerWatchState {
  id: string;
  type: 'model' | 'listing';
  checkedAt?: number | string;
  current?: { price?: number; status?: string; median?: number; min?: number; count?: number };
  events?: Partial<WatchEvent>[];
  history?: HistoryPoint[];
  targetPrice?: number | null;
  target?: number | null;
  currentPrice?: number;
  status?: string;
  targetReached?: boolean;
  paused?: boolean;
}

/** 서버 목록 항목의 이 매물 기록 (listing 항목만) */
export type ServerListingHistory = ListingHistoryPoint[];

/**
 * POST /api/watch/register {deviceId, platform:'ios', push:{type:'apns', token, env, bundleId}}
 * token = APNs 기기 토큰(hex). env = 'production'(TestFlight·App Store) | 'sandbox'(Xcode 디버그).
 */
export function registerDevice(deviceId: string, push: { token: string; env: 'production' | 'sandbox' } | null, platform: string) {
  return req<{ ok: boolean }>('/api/watch/register', {
    method: 'POST',
    body: JSON.stringify({ deviceId, platform, push: push ? { type: 'apns', token: push.token, env: push.env, bundleId: BUNDLE_ID } : null }),
  });
}

/** DELETE /api/watch/register?deviceId= — 기기·추적 정보 삭제 */
export function unregisterDevice(deviceId: string) {
  return req<{ ok: boolean }>('/api/watch/register?deviceId=' + encodeURIComponent(deviceId), { method: 'DELETE' });
}

export interface AlertPrefs {
  muted: boolean;
  quietHours: {
    enabled: boolean;
    startHour: number;
    endHour: number;
  };
  types: {
    priceDrop: boolean;
    targetReached: boolean;
    statusChange: boolean;
    newLowest: boolean;
  };
  minDropWon: number;
  minDropPct: number;
}

export const DEFAULT_ALERT_PREFS: AlertPrefs = {
  muted: false,
  quietHours: { enabled: false, startHour: 23, endHour: 8 },
  types: { priceDrop: true, targetReached: true, statusChange: true, newLowest: true },
  minDropWon: 0,
  minDropPct: 0,
};

/** GET /api/watch/prefs?deviceId= */
export async function getPrefs(deviceId: string): Promise<AlertPrefs> {
  const j = await req<{ ok?: boolean; prefs?: Partial<AlertPrefs> }>('/api/watch/prefs?deviceId=' + encodeURIComponent(deviceId));
  const p = j?.prefs || {};
  return {
    muted: !!p.muted,
    quietHours: { ...DEFAULT_ALERT_PREFS.quietHours, ...(p.quietHours || {}) },
    types: { ...DEFAULT_ALERT_PREFS.types, ...(p.types || {}) },
    minDropWon: Number(p.minDropWon) || 0,
    minDropPct: Number(p.minDropPct) || 0,
  };
}

/** PUT /api/watch/prefs {deviceId, prefs} */
export function putPrefs(deviceId: string, prefs: AlertPrefs) {
  return req<{ ok: boolean; prefs: AlertPrefs }>('/api/watch/prefs', {
    method: 'PUT',
    body: JSON.stringify({ deviceId, prefs }),
  });
}

/** PATCH /api/watch/items {deviceId, id, paused?, target?, targetPrice?} */
export function patchItem(deviceId: string, id: string, patch: { paused?: boolean; target?: number | null; targetPrice?: number | null }) {
  return req<{ ok: boolean }>('/api/watch/items', {
    method: 'PATCH',
    body: JSON.stringify({ deviceId, id, ...patch }),
  });
}

/** DELETE /api/watch/items?deviceId=&id= */
export function deleteWatchItem(deviceId: string, id: string) {
  return req<{ ok: boolean; count?: number }>(
    '/api/watch/items?deviceId=' + encodeURIComponent(deviceId) + '&id=' + encodeURIComponent(id),
    { method: 'DELETE' },
  );
}

/** DELETE /api/watch/items?deviceId=&eventId= */
export function deleteWatchEvent(deviceId: string, eventId: string) {
  return req<{ ok: boolean }>(
    '/api/watch/items?deviceId=' + encodeURIComponent(deviceId) + '&eventId=' + encodeURIComponent(eventId),
    { method: 'DELETE' },
  );
}

/** DELETE /api/watch/items?deviceId=&clearEvents=1 */
export function clearWatchEvents(deviceId: string) {
  return req<{ ok: boolean }>(
    '/api/watch/items?deviceId=' + encodeURIComponent(deviceId) + '&clearEvents=1',
    { method: 'DELETE' },
  );
}

/** PUT /api/watch/items {deviceId, items} — 추적 목록 전체를 서버와 맞춰요 */
export function putItems(deviceId: string, items: WatchItem[], prefs?: Record<string, unknown>) {
  return req<{ ok: boolean }>('/api/watch/items', { method: 'PUT', body: JSON.stringify({ deviceId, items, prefs }) });
}

/** GET /api/watch/items?deviceId=&refresh=1 */
export async function getItems(deviceId: string, refresh = false): Promise<ServerWatchState[]> {
  const j = await req<{ items?: ServerWatchState[] } | ServerWatchState[]>(
    '/api/watch/items?deviceId=' + encodeURIComponent(deviceId) + (refresh ? '&refresh=1' : ''), {}, 40000);
  return Array.isArray(j) ? j : (j && j.items) || [];
}

export function filtersOf(m: Pick<ModelWatch, 'exact' | 'loc' | 'cond'>) {
  return { exact: m.exact, loc: m.loc || null, cond: m.cond };
}

/** GET /api/watch/history?q=&filters= — 시세 기록 (중앙값·최저가·매물 수) */
export async function getHistory(q: string, filters: ReturnType<typeof filtersOf>): Promise<HistoryPoint[]> {
  const j = await req<{ points?: any[]; history?: any[] } | any[]>(
    '/api/watch/history?q=' + encodeURIComponent(q) + '&filters=' + encodeURIComponent(JSON.stringify(filters)));
  const arr: any[] = Array.isArray(j) ? j : (j && (j.points || j.history)) || [];
  return arr
    .map((p) => ({ t: typeof p.t === 'number' ? p.t : Date.parse(p.t || p.at || p.date), median: +p.median || 0, min: +p.min || 0, count: +p.count || 0 }))
    .filter((p) => isFinite(p.t) && p.median > 0)
    .sort((a, b) => a.t - b.t);
}
