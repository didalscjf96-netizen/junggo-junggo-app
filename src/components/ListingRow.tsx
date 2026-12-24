import React from 'react';
import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { Listing } from '@/lib/api';
import { color } from '@/lib/theme';
import { won } from '@/lib/format';
import { IconButton, Row } from './ui';
import { useStore } from '@/lib/store';
import { openListingDetail, type MarketStats } from '@/lib/listingNav';

/** 원본 플랫폼 외부 링크 열기 (상세 화면의 '거래하기' 버튼에서만 호출) */
export function openListing(url: string) {
  Linking.openURL(url).catch(() => {
    WebBrowser.openBrowserAsync(url, {
      controlsColor: color.accent,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    }).catch(() => {});
  });
}

/** 리스트형 매물 한 줄: 탭하면 중고중고 전용 상품 상세 화면(/listing)으로 이동해요. */
export function ListingRow({ it, q, isNew, stats }: { it: Listing; q?: string; isNew?: boolean; stats?: MarketStats }) {
  const { isWatched, toggleListing } = useStore();
  const on = isWatched(it.url);
  const sub = [isNew ? '새 매물' : null, it.site, it.region, it.posted_rel].filter(Boolean).join(' · ');
  return (
    <Row
      thumb={it.image}
      title={it.title}
      price={won(it.price)}
      sub={sub}
      onPress={() => openListingDetail({ listing: it, q, stats })}
      right={<IconButton name={on ? 'heart' : 'heart-outline'} tint={on ? color.heart : color.textMuted} label={on ? '이 매물 추적 해제' : '이 매물 추적'} onPress={() => toggleListing(it, q)} />}
    />
  );
}
