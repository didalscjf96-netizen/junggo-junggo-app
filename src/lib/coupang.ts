import { Linking } from 'react-native';
import { BASE } from '@/lib/api';

export const COUPANG_SITE = '쿠팡 반품';
export const COUPANG_LPTAG = 'AF6388109';
export const COUPANG_DISCLOSURE =
  '이 활동은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다';

export const COUPANG_CATEGORIES = [
  { label: '애플·스마트폰', q: '아이폰' },
  { label: '노트북·태블릿', q: '맥북' },
  { label: '가전·다이슨', q: '다이슨' },
  { label: '게임기·오디오', q: '에어팟' },
  { label: '반품마켓 전체', q: '반품' },
] as const;

export interface CoupangReturnItem {
  id: string;
  site: string;
  title: string;
  /** 반품 최저가 */
  price: number;
  newPrice?: number | null;
  returnCount?: number | null;
  image?: string | null;
  productId: string;
  itemId?: string | null;
  vendorItemId?: string | null;
  /** 상품별 쿠팡 파트너스 링크 (AFFSDP, lptag=AF6388109) */
  url: string;
}

export interface CoupangReturnResponse {
  ok: boolean;
  needsConfig?: boolean;
  cached?: boolean;
  updatedAt?: string;
  items: CoupangReturnItem[];
  message?: string;
  disclosure?: string;
}

export function buildCoupangPartnerUrl(parts: {
  productId?: string | null;
  itemId?: string | null;
  vendorItemId?: string | null;
}): string | null {
  if (!parts.productId || !/^\d+$/.test(parts.productId)) return null;
  let u = 'https://link.coupang.com/re/AFFSDP?lptag=' + COUPANG_LPTAG + '&pageKey=' + parts.productId;
  if (parts.itemId && /^\d+$/.test(parts.itemId)) u += '&itemId=' + parts.itemId;
  if (parts.vendorItemId && /^\d+$/.test(parts.vendorItemId)) u += '&vendorItemId=' + parts.vendorItemId;
  return u;
}

const isPartnerUrl = (u?: string | null): u is string =>
  !!u && /^https:\/\/link\.coupang\.com\/re\/AFFSDP\?lptag=AF6388109&pageKey=\d+/.test(u);

/** 서버(/api/coupang)가 쿠팡 반품 검색에서 '반품 최저가'가 있는 상품만 낮은 가격순으로 돌려줘요 */
export async function fetchCoupangReturns(query: string, signal?: AbortSignal): Promise<CoupangReturnResponse> {
  const q = query.trim();
  if (!q) return { ok: true, items: [] };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 65000);
  if (signal) signal.addEventListener('abort', () => ctrl.abort());
  try {
    const r = await fetch(BASE + '/api/coupang?q=' + encodeURIComponent(q), { signal: ctrl.signal });
    const d = (await r.json()) as Partial<CoupangReturnResponse>;
    const items = (Array.isArray(d.items) ? d.items : [])
      .map((it) => {
        const url = isPartnerUrl(it.url) ? it.url : buildCoupangPartnerUrl(it);
        return url ? { ...it, url } : null;
      })
      .filter((it): it is CoupangReturnItem => !!it && Number(it.price) > 0)
      .sort((a, b) => a.price - b.price);
    return { ok: !!d.ok, needsConfig: !!d.needsConfig, cached: d.cached, updatedAt: d.updatedAt, items, message: d.message };
  } catch {
    return { ok: false, items: [], message: '쿠팡 반품 검색을 지금 불러올 수 없어요' };
  } finally {
    clearTimeout(t);
  }
}

export async function openCoupangPartnerUrl(url?: string | null): Promise<void> {
  if (!isPartnerUrl(url)) return;
  await Linking.openURL(url).catch(() => {});
}
