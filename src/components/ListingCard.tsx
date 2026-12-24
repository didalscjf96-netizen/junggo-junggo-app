/**
 * 크림·무신사 스타일 2열 큰 사진 매물 카드 & 그리드.
 * 탭하면 외부 브라우저 대신 중고중고 전용 상품 상세 화면(/listing)으로 이동해요.
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { Listing } from '@/lib/api';
import { color, platformStyle, radius, space } from '@/lib/theme';
import { man, won } from '@/lib/format';
import { useStore } from '@/lib/store';
import { openListingDetail, type MarketStats } from '@/lib/listingNav';
import { EmptyPhotoIcon } from './Icons';

export interface ListingCardProps {
  it: Listing;
  q?: string;
  stats?: MarketStats;
  isNew?: boolean;
}

function dealLabel(price: number, median?: number): string | null {
  if (!median || median <= 0 || !price || price <= 0) return null;
  const diff = median - price;
  const pct = (diff / median) * 100;
  if (pct < 7 || diff < 5000) return null;
  if (diff >= 10000) return `시세보다 ${man(diff)}↓`;
  return `-${Math.round(pct)}%`;
}

export function ListingCard({ it, q, stats, isNew }: ListingCardProps) {
  const { isWatched, toggleListing } = useStore();
  const saved = isWatched(it.url);
  const pf = platformStyle(it.site);
  const deal = dealLabel(it.price, stats?.median);
  const meta = [it.region, it.posted_rel].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={() => openListingDetail({ listing: it, q, stats })}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.86 }]}
    >
      <View style={s.photoWrap}>
        {it.image ? (
          <Image source={{ uri: it.image }} style={s.photo} resizeMode="cover" />
        ) : (
          <View style={s.photoEmpty}>
            <EmptyPhotoIcon size={30} tint="#CBD5E1" />
          </View>
        )}

        {/* 좌상단 플랫폼 컬러 뱃지 */}
        <View style={s.pfBadge}>
          <View style={[s.pfDot, { backgroundColor: pf.solid }]} />
          <Text style={[s.pfText, { color: pf.text }]} numberOfLines={1}>{pf.label}</Text>
        </View>

        {/* 우상단 찜 버튼 */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            toggleListing(it, q);
          }}
          hitSlop={8}
          accessibilityLabel={saved ? '이 매물 추적 해제' : '이 매물 추적'}
          style={s.heartBtn}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={17} color={saved ? color.heart : color.text} />
        </Pressable>

        {/* 좌하단 시세 대비 꿀매 뱃지 또는 NEW 뱃지 */}
        {deal ? (
          <View style={s.dealBadge}>
            <Text style={s.dealText}>{deal}</Text>
          </View>
        ) : isNew ? (
          <View style={s.newBadge}>
            <Text style={s.newText}>NEW</Text>
          </View>
        ) : null}
      </View>

      <View style={s.body}>
        <Text style={s.title} numberOfLines={2}>{it.title}</Text>
        <Text style={s.price} numberOfLines={1}>{won(it.price)}</Text>
        {meta ? <Text style={s.meta} numberOfLines={1}>{meta}</Text> : null}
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
  const rows = Math.ceil(count / 2);
  return (
    <View style={s.grid}>
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={s.gridRow}>
          <View style={s.gridCell}>
            <View style={s.skelPhoto} />
            <View style={[s.skelLine, { width: '90%', marginTop: 10 }]} />
            <View style={[s.skelLine, { width: '55%', height: 16, marginTop: 6 }]} />
          </View>
          <View style={s.gridCell}>
            <View style={s.skelPhoto} />
            <View style={[s.skelLine, { width: '82%', marginTop: 10 }]} />
            <View style={[s.skelLine, { width: '50%', height: 16, marginTop: 6 }]} />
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
    backgroundColor: color.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EFEFF1',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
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
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 0.5,
    borderColor: 'rgba(20,20,24,0.08)',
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
    backgroundColor: 'rgba(255,255,255,0.92)',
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
    backgroundColor: color.text,
  },
  dealText: { fontSize: 10.5, fontWeight: '700', color: '#4ADE80', letterSpacing: -0.2 },
  newBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: color.text,
  },
  newText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.3 },
  body: { paddingTop: 9, gap: 3 },
  title: { fontSize: 13.5, lineHeight: 18, color: color.text, fontWeight: '400', letterSpacing: -0.25 },
  price: { fontSize: 16, lineHeight: 21, color: color.text, fontWeight: '800', letterSpacing: -0.4, marginTop: 1 },
  meta: { fontSize: 11.5, lineHeight: 15, color: color.textMuted, letterSpacing: -0.1 },
  grid: { paddingHorizontal: space.lg, gap: 20 },
  gridRow: { flexDirection: 'row', gap: 12 },
  gridCell: { flex: 1 },
  skelPhoto: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: color.surface },
  skelLine: { height: 13, borderRadius: 5, backgroundColor: color.surface },
});
