/**
 * 크림·무신사 스타일 2열 상품 카드 — 정사각형 큰 사진 + 플랫폼 배지 + 하트 + 시세 대비 절약 뱃지
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { Listing } from '@/lib/api';
import { openListingDetail, type MarketStats } from '@/lib/listingNav';
import { useStore } from '@/lib/store';
import { radius, space, useTheme } from '@/lib/theme';
import { man, won } from '@/lib/format';
import { isReliableDeal } from '@/lib/market';
import { tapLight, tapSuccess } from '@/lib/haptics';

interface CardProps {
  it: Listing;
  q?: string;
  stats?: MarketStats;
  isNew?: boolean;
  onPress?: () => void;
}

export function ListingCard({ it, q, stats, isNew, onPress }: CardProps) {
  const { isWatched, toggleListing, showToast } = useStore();
  const { colors, isDark, platformStyle } = useTheme();
  const watched = isWatched(it.url);
  const pf = platformStyle(it.site);
  const safeDeal = Boolean(stats?.median && isReliableDeal(it.price, stats.median));
  const diff = safeDeal && stats?.median ? stats.median - it.price : 0;
  const deal = diff >= 10000;

  const handleOpen = () => {
    tapLight();
    if (onPress) onPress();
    else openListingDetail({ listing: it, q, stats });
  };

  const handleHeart = () => {
    const next = !watched;
    if (next) tapSuccess();
    else tapLight();
    toggleListing(it, q);
    showToast(next ? '이 매물 추적을 시작했어요' : '매물 추적을 해제했어요');
  };

  const meta = [it.region, it.posted_rel].filter(Boolean).join(' · ');

  return (
    <Pressable onPress={handleOpen} style={({ pressed }) => [s.card, pressed && { opacity: 0.88 }]}>
      <View style={[s.photoWrap, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {it.image ? (
          <Image source={{ uri: it.image }} style={s.photo} resizeMode="cover" />
        ) : (
          <View style={[s.photoEmpty, { backgroundColor: colors.surface }]}>
            <Ionicons name="image-outline" size={28} color={colors.textMuted} />
          </View>
        )}

        <View
          style={[
            s.pfBadge,
            {
              backgroundColor: isDark ? 'rgba(20,20,24,0.88)' : 'rgba(255,255,255,0.94)',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,24,0.08)',
            },
          ]}
        >
          <View style={[s.pfDot, { backgroundColor: pf.solid }]} />
          <Text style={[s.pfText, { color: pf.text }]} numberOfLines={1}>{pf.label}</Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            handleHeart();
          }}
          hitSlop={8}
          accessibilityLabel={watched ? '추적 해제' : '이 매물 추적'}
          style={[
            s.heartBtn,
            { backgroundColor: isDark ? 'rgba(20,20,24,0.88)' : 'rgba(255,255,255,0.92)' },
          ]}
        >
          <Ionicons
            name={watched ? 'heart' : 'heart-outline'}
            size={17}
            color={watched ? colors.heart : colors.text}
          />
        </Pressable>

        {deal ? (
          <View style={[s.dealBadge, { backgroundColor: isDark ? '#064E3B' : '#141418' }]}>
            <Text style={s.dealText}>시세보다 {man(diff)}↓</Text>
          </View>
        ) : isNew ? (
          <View style={[s.newBadge, { backgroundColor: colors.accent }]}>
            <Text style={[s.newText, { color: colors.onAccent }]}>NEW</Text>
          </View>
        ) : null}
      </View>

      <View style={s.body}>
        <Text style={[s.title, { color: colors.text }]} numberOfLines={2}>{it.title}</Text>
        <Text style={[s.price, { color: colors.text }]} numberOfLines={1}>{won(it.price)}</Text>
        {meta ? <Text style={[s.meta, { color: colors.textMuted }]} numberOfLines={1}>{meta}</Text> : null}
      </View>
    </Pressable>
  );
}

/** ScrollView 안에서 쓰는 2열 상품 그리드 */
export function ListingGrid({ items, q, stats, newUrls }: { items: Listing[]; q?: string; stats?: MarketStats; newUrls?: string[] }) {
  const newSet = newUrls?.length ? new Set(newUrls) : null;
  const pairs: Listing[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push(items.slice(i, i + 2));
  }
  return (
    <View style={s.grid}>
      {pairs.map((pair, idx) => (
        <View key={pair[0].url + idx} style={s.gridRow}>
          <View style={s.gridCell}>
            <ListingCard it={pair[0]} q={q} stats={stats} isNew={newSet?.has(pair[0].url)} />
          </View>
          <View style={s.gridCell}>
            {pair[1] ? <ListingCard it={pair[1]} q={q} stats={stats} isNew={newSet?.has(pair[1].url)} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** 2열 로딩 스켈레톤 */
export function ListingGridSkeleton({ count = 6 }: { count?: number }) {
  const { colors } = useTheme();
  const rows = Math.ceil(count / 2);
  return (
    <View style={s.grid}>
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={s.gridRow}>
          <View style={s.gridCell}>
            <View style={[s.skelPhoto, { backgroundColor: colors.surface }]} />
            <View style={[s.skelLine, { backgroundColor: colors.surface, width: '90%', marginTop: 10 }]} />
            <View style={[s.skelLine, { backgroundColor: colors.surface, width: '55%', height: 16, marginTop: 6 }]} />
          </View>
          <View style={s.gridCell}>
            <View style={[s.skelPhoto, { backgroundColor: colors.surface }]} />
            <View style={[s.skelLine, { backgroundColor: colors.surface, width: '82%', marginTop: 10 }]} />
            <View style={[s.skelLine, { backgroundColor: colors.surface, width: '50%', height: 16, marginTop: 6 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flex: 1 },
  photoWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pfBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 0.5,
  },
  pfDot: { width: 6, height: 6, borderRadius: 3 },
  pfText: { fontSize: 10.5, fontWeight: '700', letterSpacing: -0.2 },
  heartBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dealText: { fontSize: 10.5, fontWeight: '700', color: '#4ADE80', letterSpacing: -0.2 },
  newBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  newText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },
  body: { paddingTop: 9, gap: 3 },
  title: { fontSize: 13.5, lineHeight: 18, fontWeight: '400', letterSpacing: -0.25 },
  price: { fontSize: 16, lineHeight: 21, fontWeight: '800', letterSpacing: -0.4, marginTop: 1 },
  meta: { fontSize: 11.5, lineHeight: 15, letterSpacing: -0.1 },
  grid: { paddingHorizontal: space.lg, gap: 20 },
  gridRow: { flexDirection: 'row', gap: 12 },
  gridCell: { flex: 1 },
  skelPhoto: { width: '100%', aspectRatio: 1, borderRadius: radius.md },
  skelLine: { height: 13, borderRadius: 5 },
});
