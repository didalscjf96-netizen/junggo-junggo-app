import React from 'react';
import * as WebBrowser from 'expo-web-browser';
import type { Listing } from '@/lib/api';
import { color } from '@/lib/theme';
import { won } from '@/lib/format';
import { IconButton, Row } from './ui';
import { useStore } from '@/lib/store';

export function openListing(url: string) {
  WebBrowser.openBrowserAsync(url, { controlsColor: color.accent, presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET }).catch(() => {});
}

/** 검색·상세 화면의 매물 한 줄: 썸네일, 제목, 가격, "마켓 · 지역 · 시간" */
export function ListingRow({ it, q, isNew }: { it: Listing; q?: string; isNew?: boolean }) {
  const { isWatched, toggleListing } = useStore();
  const on = isWatched(it.url);
  const sub = [isNew ? '새 매물' : null, it.site, it.region, it.posted_rel].filter(Boolean).join(' · ');
  return (
    <Row
      thumb={it.image}
      title={it.title}
      price={won(it.price)}
      sub={sub}
      onPress={() => openListing(it.url)}
      right={<IconButton name={on ? 'heart' : 'heart-outline'} tint={on ? color.accent : color.textMuted} label={on ? '찜 해제' : '찜하기'} onPress={() => toggleListing(it, q)} />}
    />
  );
}
