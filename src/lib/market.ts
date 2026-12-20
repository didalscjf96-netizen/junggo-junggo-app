/** 사이트(index.html)와 같은 규칙으로 매물을 거르고 시세를 계산해요. */
import type { Condition, Listing } from './api';

const ACC = /스탠드|행거|케이스|필름|강화유리|충전기|케이블|어댑터|거치대|스트랩|보호|커버|스킨|젠더|이어폰|박스만|공박스|이어팁|only|버튼캡|스틱\s*커버/i;
const BUY = /삽니다|구매합니다|매입|구해요|구합니다/;
const GRAB = /잡아드|취소분|대리구매|대행/;
const SWAP = /교환|교신|교체시/;
const BROKEN = /부품|고장|파손폰|깨진폰|액정\s*깨짐|부분품/;
const FAKE = /차이팟|짭팟|레플|가품/;
const WARN = /사기꾼|조심하세요/;
const VARIANT = /(프로|pro|맥스|max|플러스|plus|미니|mini|울트라|ultra|엣지|edge|\bfe\b|라이트|lite)/i;

export function condOf(title: string): Exclude<Condition, '전체'> {
  if (/미개봉|새상품|새제품|새것|풀박스\s*미개봉|박스\s*미개봉/.test(title) && !/거의\s*새/.test(title)) return '미개봉·새상품';
  if (/s급|에스급|a\+|거의\s*새|상태\s*최상|민트|극미품|풀박/i.test(title)) return 'S급·거의새것';
  return '일반';
}

export function median(a: number[]): number {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** 검색어에 없는 변형 모델(프로·맥스·플러스 등)이 제목에 있으면 다른 모델로 봐요. */
export function isOtherModel(title: string, q: string): boolean {
  const qv = (q.match(new RegExp(VARIANT.source, 'gi')) || []).map((s) => s.toLowerCase());
  const tv = (title.match(new RegExp(VARIANT.source, 'gi')) || []).map((s) => s.toLowerCase());
  const norm = (s: string) => ({ 프로: 'pro', 맥스: 'max', 플러스: 'plus', 미니: 'mini', 울트라: 'ultra', 엣지: 'edge', 라이트: 'lite' } as Record<string, string>)[s] || s;
  const qs = new Set(qv.map(norm));
  return tv.map(norm).some((v) => !qs.has(v));
}

export type Flag = '부속품' | '구매글' | '교환글' | '고장·부품' | '가품 의심' | '미끼가격 의심' | null;

export function flagOf(it: Listing): Flag {
  const t = it.title;
  if (BUY.test(t) || GRAB.test(t)) return '구매글';
  if (SWAP.test(t)) return '교환글';
  if (FAKE.test(t) || WARN.test(t)) return '가품 의심';
  if (BROKEN.test(t) || it.broken) return '고장·부품';
  if (ACC.test(t)) return '부속품';
  return null;
}

export interface Opts { exact: boolean; cond?: Condition; site?: string; localOnly?: boolean }

export interface Analysis {
  rows: (Listing & { cond: Exclude<Condition, '전체'>; other: boolean })[];
  median: number;
  min: number;
  max: number;
  count: number;
  byCond: Record<Exclude<Condition, '전체'>, { median: number; count: number }>;
  hidden: number;
  bySite: Record<string, number>;
}

export function analyze(items: Listing[], q: string, o: Opts): Analysis {
  let hidden = 0;
  const base = items
    .filter((it) => it && it.price >= 1000 && it.status !== '판매완료')
    .map((it) => ({ ...it, cond: condOf(it.title), other: isOtherModel(it.title, q) }))
    .filter((it) => {
      if (flagOf(it) || (o.exact && it.other)) { hidden++; return false; }
      return true;
    });
  const m0 = median(base.map((x) => x.price));
  // 시세의 12% 미만은 미끼가격으로 보고 빼요.
  const clean = base.filter((x) => { if (m0 && x.price < m0 * 0.12) { hidden++; return false; } return true; });
  const byCond = {} as Analysis['byCond'];
  for (const c of ['미개봉·새상품', 'S급·거의새것', '일반'] as const) {
    const p = clean.filter((x) => x.cond === c).map((x) => x.price);
    byCond[c] = { median: median(p), count: p.length };
  }
  const bySite: Record<string, number> = {};
  for (const x of clean) bySite[x.site] = (bySite[x.site] || 0) + 1;
  let rows = clean;
  if (o.cond && o.cond !== '전체') rows = rows.filter((x) => x.cond === o.cond);
  if (o.site && o.site !== '전체') rows = rows.filter((x) => x.site === o.site);
  if (o.localOnly) rows = rows.filter((x) => x.rg === 1);
  rows = rows.slice().sort((a, b) => a.price - b.price); // 최저가가 항상 맨 위
  const prices = rows.map((x) => x.price);
  return {
    rows,
    median: median(prices),
    min: prices[0] || 0,
    max: prices[prices.length - 1] || 0,
    count: prices.length,
    byCond,
    hidden,
    bySite,
  };
}
