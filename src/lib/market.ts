/** 사이트(lib/filters.js)와 같은 규칙으로 액세서리·잡글을 거르고 시세를 계산해요 */
import type { Condition, Listing } from './api';

const ACC = /스탠드|행거|케이스|범퍼|라인스톤|어반소피스티케이션|케이스티파이|casetify|리그\s*킷|rig\s*kit|케이지|필름|강화유리|보호\s*필름|렌즈\s*필름|충전기|케이블|어댑터|맥세이프|magsafe|거치대|파우치|슬리브|가방|키스킨|스트랩|밴드|보호|커버|스킨|젠더|이어폰|박스만|공박스|빈박스|설명서|이어팁|충전\s*케이스|only|버튼캡|스틱\s*커버/i;
const ACC_STRICT = /어반소피스티케이션|케이스티파이|casetify|라인스톤|리그\s*킷|rig\s*kit|케이지|키스킨|강화유리|보호\s*필름|렌즈\s*필름|빈박스|공박스|박스만|설명서/i;
const FOR_USE = /(?:아이폰|iphone|갤럭시|galaxy|맥북|macbook|아이패드|ipad|에어팟|airpods|워치|watch|스위치|switch|플스|ps\s*5|다이슨|dyson|프로\s*맥스|프로|맥스|플러스|울트라|미니|에어|라이트|pro\s*max|pro|max|plus|ultra|mini|air|\d{1,2})\s*용(?=$|[\s,.)\]\/\-·!~])|전용(?=$|[\s,.)\]\/\-·!~]|\s*(?:케이스|필름|거치대|커버|파우치|충전기|스트랩|케이지|리그))|호환(?=$|[\s,.)\]\/\-·!~])/i;
const BUY = /삽니다|구매합니다|매입|구해요|구합니다/;
const RENT = /렌탈|대여/;
const GRAB = /잡아드|취소분|대리구매|대행/;
const SWAP = /교환|교신|교체시/;
const BROKEN = /부품용|부품|고장|파손|깨진폰|액정\s*깨짐|액정깨짐|부분품/;
const PART = /왼쪽|오른쪽|좌측만|우측만|한쪽만|한쪽|유닛만|유닛|단품|안장|낱개/;
const FAKE = /차이팟|짭팟|레플|가품/;
const WARN = /사기꾼|조심하세요/;
const FULL = /풀박|풀세트|풀구성|세트|일괄|포함|\+|＆|&|양쪽|본체와|와\s*케이스/;
const EAR = /에어팟|버즈|이어폰|헤드폰|airpods/i;
const STRICTQ = /아이폰|갤럭시|아이패드|맥북|에어팟|버즈|닌텐도|스위치|플스|ps\s*5|애플\s*워치|갤럭시\s*탭|다이슨/i;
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

/** 검색어에 없는 변형 모델(프로·맥스·플러스 등)이 제목에 있으면 다른 모델로 봐요 */
export function isOtherModel(title: string, q: string): boolean {
  const qv = (q.match(new RegExp(VARIANT.source, 'gi')) || []).map((s) => s.toLowerCase());
  const tv = (title.match(new RegExp(VARIANT.source, 'gi')) || []).map((s) => s.toLowerCase());
  const norm = (s: string) => ({ 프로: 'pro', 맥스: 'max', 플러스: 'plus', 미니: 'mini', 울트라: 'ultra', 엣지: 'edge', 라이트: 'lite' } as Record<string, string>)[s] || s;
  const qs = new Set(qv.map(norm));
  return tv.map(norm).some((v) => !qs.has(v));
}

export type Flag = '부속품' | '구매글' | '렌탈·대여' | '교환글' | '고장·부품' | '단품·유닛' | '가품 의심' | '미끼가격 의심' | null;

export function flagOf(it: Listing, q = '', md = 0): Flag {
  const t = it.title || '';
  const qq = String(q || '');
  const asks = (re: RegExp) => re.test(qq);

  if ((BUY.test(t) && !asks(BUY)) || GRAB.test(t)) return '구매글';
  if (RENT.test(t) && !asks(RENT)) return '렌탈·대여';
  if (SWAP.test(t)) return '교환글';
  if (FAKE.test(t) || WARN.test(t)) return '가품 의심';
  if ((BROKEN.test(t) || it.broken) && !asks(BROKEN)) return '고장·부품';
  if (!asks(ACC) && !asks(FOR_USE)) {
    if (ACC_STRICT.test(t)) return '부속품';
    if (FOR_USE.test(t)) return '부속품';
  }
  const ear = asks(EAR);
  const accMatch = ACC.test(ear ? t.replace(/이어폰|헤드폰/g, '') : t) && !asks(ACC);
  if (accMatch && !(FULL.test(t) && (!md || it.price >= md * 0.35))) return '부속품';
  if (PART.test(t) && !asks(PART)) return '단품·유닛';
  if (ear && /본체|충전\s*케이스|충전기만/.test(t) && !FULL.test(t) && !/유닛\s*포함/.test(t)) return '부속품';
  return null;
}

/** 시세 대비 35% 미만 극단적 저가 매물은 액세서리·미끼가격 가능성이 높아 꿀매물/배지에서 제외해요 */
export function isReliableDeal(price: number, marketMedian: number): boolean {
  if (!price || !marketMedian) return false;
  if (price >= marketMedian) return false;
  if (marketMedian >= 80_000 && price < marketMedian * 0.35) return false;
  return true;
}

export type StatusFilter = '판매중만' | '전체' | '판매중' | '예약중' | '판매완료';

export interface Opts {
  exact: boolean;
  cond?: Condition;
  site?: string;
  localOnly?: boolean;
  excludeJunk?: boolean;
  statusFilter?: StatusFilter;
  minPrice?: number;
  maxPrice?: number;
}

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
  const excludeJunk = o.excludeJunk !== false;
  const statusFilter: StatusFilter = o.statusFilter || '판매중만';
  let hidden = 0;

  const statusOk = (st?: string) => {
    const s = st || '판매중';
    if (statusFilter === '전체') return true;
    if (statusFilter === '판매중만' || statusFilter === '판매중') return s !== '판매완료' && s !== '예약중';
    return s === statusFilter;
  };

  const valid = items
    .filter((it) => it && it.price >= 1000 && statusOk(it.status))
    .map((it) => ({ ...it, cond: condOf(it.title), other: isOtherModel(it.title, q) }));

  const preMd = median(valid.filter((it) => !it.other).map((it) => it.price)) || median(valid.map((it) => it.price));

  const base = valid.filter((it) => {
    if (o.exact && it.other) { hidden++; return false; }
    if (excludeJunk && flagOf(it, q, preMd)) { hidden++; return false; }
    return true;
  });

  const m0 = median(base.map((x) => x.price));
  const strict = STRICTQ.test(q || '');
  const floorRatio = strict ? 0.25 : 0.12;
  const clean = excludeJunk
    ? base.filter((x) => {
        if (m0 && x.price < m0 * floorRatio) { hidden++; return false; }
        return true;
      })
    : base;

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
  if (o.minPrice && o.minPrice > 0) rows = rows.filter((x) => x.price >= o.minPrice!);
  if (o.maxPrice && o.maxPrice > 0) rows = rows.filter((x) => x.price <= o.maxPrice!);
  rows = rows.slice().sort((a, b) => a.price - b.price);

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

/** 홈 랜덤 꿀매물 4개 선별: 잡글·액세서리·시세 35% 미만 이상치를 제외하고 시세 이하 최저가 4개를 뽑아요 */
export function pickHomeDeals(items: Listing[], q: string, limit = 4): {
  deals: (Listing & { cond: Exclude<Condition, '전체'>; other: boolean })[];
  median: number;
  count: number;
} {
  const a = analyze(items, q, { exact: true, excludeJunk: true, statusFilter: '판매중만' });
  const safe = a.rows.filter((x) => {
    if (a.median >= 80_000 && x.price < a.median * 0.35) return false;
    return true;
  });
  return {
    deals: safe.slice(0, limit),
    median: a.median,
    count: safe.length,
  };
}
