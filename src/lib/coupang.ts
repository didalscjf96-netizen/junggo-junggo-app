import { Linking } from 'react-native';

export const COUPANG_LPTAG = 'AF6388109';
export const COUPANG_PARTNER_FALLBACK = 'https://link.coupang.com/a/jJHyNvsIvc';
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
  title: string;
  price: number;
  originalPrice?: number;
  discountPct?: number;
  grade: string;
  image?: string;
  productId?: string;
  itemId?: string;
  vendorItemId?: string;
  url: string;
  partnerUrl: string;
}

export function buildCoupangPartnerUrl(parts: {
  productId?: string;
  itemId?: string;
  vendorItemId?: string;
}): string {
  if (parts.productId && /^\d+$/.test(parts.productId)) {
    const qs = new URLSearchParams({
      lptag: COUPANG_LPTAG,
      pageKey: parts.productId,
    });
    if (parts.itemId && /^\d+$/.test(parts.itemId)) qs.set('itemId', parts.itemId);
    if (parts.vendorItemId && /^\d+$/.test(parts.vendorItemId)) qs.set('vendorItemId', parts.vendorItemId);
    return `https://link.coupang.com/re/AFFSDP?${qs.toString()}`;
  }
  return COUPANG_PARTNER_FALLBACK;
}

export function buildCoupangReturnSearchUrl(query: string): string {
  const q = query.trim() || '반품';
  return `https://m.coupang.com/nm/search?q=${encodeURIComponent(q)}&offerCondition=RETURN&isUsed=true`;
}

export async function openCoupangPartnerUrl(url?: string): Promise<void> {
  const target = url || COUPANG_PARTNER_FALLBACK;
  try {
    await Linking.openURL(target);
  } catch {
    if (target !== COUPANG_PARTNER_FALLBACK) {
      await Linking.openURL(COUPANG_PARTNER_FALLBACK).catch(() => {});
    }
  }
}
