import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as api from '@/lib/api';
import { pickHomeDeals } from '@/lib/market';
import { useStore } from '@/lib/store';
import { waitRegion } from '@/lib/pick';
import { openListingDetail } from '@/lib/listingNav';
import { radius, space, useTheme } from '@/lib/theme';
import { won } from '@/lib/format';
import { tapLight, tapSelect } from '@/lib/haptics';
import { Field } from '@/components/ui';
import { ListingGrid, ListingGridSkeleton } from '@/components/ListingCard';
import { CharacterMark } from '@/components/Icons';

const POPULAR_KEYWORDS = [
  '아이폰 16',
  '맥북 에어',
  '에어팟 프로',
  '아이패드',
  '닌텐도 스위치',
  '다이슨',
  '플레이스테이션 5',
  '갤럭시 S25',
];

const RANDOM_POOL = [
  '아이폰 16',
  '맥북 에어 M3',
  '에어팟 프로 2',
  '아이패드 에어',
  '닌텐도 스위치 OLED',
  '다이슨 에어랩',
  '소니 WH-1000XM5',
  '플레이스테이션 5',
];

function pickRandomItem(exclude?: string): string {
  const candidates = exclude ? RANDOM_POOL.filter((x) => x !== exclude) : RANDOM_POOL;
  return candidates[Math.floor(Math.random() * candidates.length)] || RANDOM_POOL[0];
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const {
    models,
    listings,
    settings,
    setSettings,
    recentSearches,
    removeRecentSearch,
    clearRecentSearches,
    addRecentSearch,
    recentListings,
    clearRecentListings,
    showToast,
  } = useStore();
  const { colors, isDark } = useTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [q, setQ] = useState('');
  const [randomItem, setRandomItem] = useState<string>(() => pickRandomItem());
  const [feed, setFeed] = useState<api.SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const loc = settings.region?.id || null;

  const loadFeed = useCallback(
    async (keyword: string) => {
      setLoading(true);
      try {
        const res = await api.search(keyword, loc);
        setFeed(res);
      } catch {
        setFeed(null);
      } finally {
        setLoading(false);
      }
    },
    [loc],
  );

  useEffect(() => {
    loadFeed(randomItem);
  }, [randomItem, loadFeed]);

  const go = (keyword: string, tab?: string) => {
    const v = keyword.trim();
    if (!v) return;
    tapLight();
    addRecentSearch(v);
    router.push({ pathname: '/search', params: tab ? { q: v, tab } : { q: v } });
  };

  const openRegion = () => {
    tapLight();
    waitRegion((r) => setSettings({ region: r }));
    router.push('/region');
  };

  const reroll = () => {
    tapSelect();
    setRandomItem((prev) => pickRandomItem(prev));
  };

  const onRefresh = async () => {
    setRefreshing(true);
    const next = pickRandomItem(randomItem);
    setRandomItem(next);
    try {
      const res = await api.search(next, loc);
      setFeed(res);
    } catch {
      setFeed(null);
    } finally {
      setRefreshing(false);
    }
  };

  const picked = useMemo(() => {
    if (!feed) return null;
    return pickHomeDeals(feed.items, feed.q || randomItem, 4);
  }, [feed, randomItem]);

  const stats = picked
    ? {
        median: picked.median,
        min: picked.deals[0]?.price || 0,
        max: picked.deals[picked.deals.length - 1]?.price || 0,
        count: picked.count,
      }
    : undefined;

  return (
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: space.xxl + 32 }}
        onScroll={(e) => setShowTop(e.nativeEvent.contentOffset.y > 400)}
        scrollEventThrottle={100}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.text}
          />
        }
      >
        {/* 상단 브랜드 + 지역 선택 */}
        <View style={[s.topBar, { paddingTop: insets.top + 10 }]}>
          <View style={s.brandRow}>
            <CharacterMark size={30} />
            <Text style={[s.brandName, { color: colors.text }]}>중고중고</Text>
          </View>
          <Pressable
            onPress={openRegion}
            hitSlop={8}
            style={({ pressed }) => [
              s.regionBtn,
              { backgroundColor: colors.surface, borderColor: colors.line },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Ionicons name="location-outline" size={14} color={colors.text} />
            <Text style={[s.regionText, { color: colors.text }]} numberOfLines={1}>
              {settings.region ? settings.region.label : '전국'}
            </Text>
            <Ionicons name="chevron-down" size={13} color={colors.textSub} />
          </Pressable>
        </View>

        {/* 검색 중심 히어로 */}
        <View style={s.hero}>
          <Text style={[s.heroTitle, { color: colors.text }]}>
            당근·번개·중고나라{'\n'}최저가 한 번에 비교해요
          </Text>
          <View style={s.searchWrap}>
            <Field
              icon="search-outline"
              big
              bordered
              value={q}
              onChangeText={setQ}
              onSubmitEditing={() => go(q)}
              returnKeyType="search"
              placeholder="찾는 물건을 검색해 보세요"
              trailing={
                q ? (
                  <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="지우기">
                    <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null
              }
            />
          </View>

          {/* 인기 검색어 칩 */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipRow}
          >
            {POPULAR_KEYWORDS.map((kw) => (
              <Pressable
                key={kw}
                onPress={() => go(kw)}
                style={({ pressed }) => [
                  s.popChip,
                  { backgroundColor: colors.surface, borderColor: colors.line },
                  pressed && { backgroundColor: colors.surfacePressed },
                ]}
              >
                <Text style={[s.popChipText, { color: colors.text }]}>{kw}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* 최근 검색어 (있을 때만 표시) */}
        {recentSearches.length > 0 ? (
          <View style={s.stripSection}>
            <View style={s.stripHead}>
              <Text style={[s.stripTitle, { color: colors.text }]}>최근 검색어</Text>
              <Pressable
                onPress={() => {
                  tapLight();
                  clearRecentSearches();
                  showToast('최근 검색어를 비웠어요');
                }}
                hitSlop={8}
              >
                <Text style={[s.stripAction, { color: colors.textMuted }]}>전체 삭제</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
              {recentSearches.map((kw) => (
                <View
                  key={kw}
                  style={[s.recentChip, { backgroundColor: colors.card, borderColor: colors.line }]}
                >
                  <Pressable onPress={() => go(kw)} hitSlop={4}>
                    <Text style={[s.recentChipText, { color: colors.text }]}>{kw}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      tapLight();
                      removeRecentSearch(kw);
                    }}
                    hitSlop={6}
                    accessibilityLabel={kw + ' 삭제'}
                  >
                    <Ionicons name="close" size={13} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* 최근 본 매물 (있을 때만 표시) */}
        {recentListings.length > 0 ? (
          <View style={s.stripSection}>
            <View style={s.stripHead}>
              <Text style={[s.stripTitle, { color: colors.text }]}>최근 본 매물</Text>
              <Pressable
                onPress={() => {
                  tapLight();
                  clearRecentListings();
                  showToast('최근 본 매물을 비웠어요');
                }}
                hitSlop={8}
              >
                <Text style={[s.stripAction, { color: colors.textMuted }]}>비우기</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.recentListRow}>
              {recentListings.slice(0, 12).map((item) => (
                <Pressable
                  key={item.url}
                  onPress={() => {
                    tapLight();
                    openListingDetail({ listing: item });
                  }}
                  style={({ pressed }) => [
                    s.recentCard,
                    { backgroundColor: colors.card, borderColor: colors.line },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={[s.recentThumb, { backgroundColor: colors.surface }]} />
                  ) : (
                    <View style={[s.recentThumb, s.recentThumbEmpty, { backgroundColor: colors.surface }]}>
                      <Ionicons name="image-outline" size={20} color={colors.textMuted} />
                    </View>
                  )}
                  <Text style={[s.recentTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[s.recentPrice, { color: colors.text }]} numberOfLines={1}>
                    {won(item.price)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* 추적 요약 2개 필 */}
        <View style={s.trackPillsRow}>
          <Pressable
            onPress={() => { tapLight(); router.push('/track'); }}
            style={({ pressed }) => [
              s.trackPill,
              { backgroundColor: colors.surface, borderColor: colors.line },
              pressed && { opacity: 0.82 },
            ]}
          >
            <Ionicons name="heart-outline" size={15} color={colors.text} />
            <Text style={[s.trackPillLabel, { color: colors.textSub }]}>이 매물 추적</Text>
            <Text style={[s.trackPillCount, { color: colors.text }]}>{listings.length}</Text>
          </Pressable>
          <Pressable
            onPress={() => { tapLight(); router.push('/track'); }}
            style={({ pressed }) => [
              s.trackPill,
              { backgroundColor: colors.surface, borderColor: colors.line },
              pressed && { opacity: 0.82 },
            ]}
          >
            <Ionicons name="pulse-outline" size={15} color={colors.text} />
            <Text style={[s.trackPillLabel, { color: colors.textSub }]}>전체 시세 추적</Text>
            <Text style={[s.trackPillCount, { color: colors.text }]}>{models.length}</Text>
          </Pressable>
        </View>

        {/* 하단 섹션 — 오늘의 랜덤 꿀매물 4개 */}
        <View style={[s.dealSection, { borderTopColor: colors.line }]}>
          <View style={s.dealHead}>
            <View style={{ flex: 1 }}>
              <Text style={[s.dealTitle, { color: colors.text }]} numberOfLines={1}>
                오늘의 랜덤 꿀매물 · {randomItem}
              </Text>
              <Text style={[s.dealSub, { color: colors.textSub }]}>
                케이스·잡글을 뺀 최저가 매물 4개예요
              </Text>
            </View>
          </View>

          <View style={s.dealActions}>
            <Pressable
              onPress={reroll}
              style={({ pressed }) => [
                s.rerollBtn,
                { backgroundColor: colors.surface, borderColor: colors.line },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Ionicons name="refresh" size={14} color={colors.text} />
              <Text style={[s.rerollText, { color: colors.text }]}>다른 추천</Text>
            </Pressable>
            <Pressable
              onPress={() => go(randomItem)}
              hitSlop={8}
              style={s.moreBtn}
            >
              <Text style={[s.moreText, { color: colors.textSub }]}>전체 보기</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textSub} />
            </Pressable>
          </View>

          {loading ? (
            <ListingGridSkeleton count={4} />
          ) : picked && picked.deals.length > 0 ? (
            <ListingGrid items={picked.deals} q={randomItem} stats={stats} />
          ) : (
            <View style={[s.emptyBox, { backgroundColor: colors.surface }]}>
              <Text style={[s.emptyText, { color: colors.textSub }]}>
                지금은 조건에 맞는 매물이 적어요
              </Text>
              <Pressable onPress={reroll} style={[s.emptyRetry, { backgroundColor: colors.accent }]}>
                <Text style={[s.emptyRetryText, { color: colors.onAccent }]}>다른 품목 보기</Text>
              </Pressable>
            </View>
          )}

          {/* 쿠팡 반품 최저가 컴팩트 배너 */}
          <Pressable
            onPress={() => go(randomItem, '쿠팡 반품')}
            style={({ pressed }) => [
              s.cpBanner,
              {
                backgroundColor: isDark ? '#0D223A' : '#EBF4FF',
                borderColor: isDark ? '#1E3A5F' : '#BFDBFE',
              },
              pressed && { opacity: 0.85 },
            ]}
          >
            <View style={s.cpLeft}>
              <View style={s.cpDot} />
              <Text style={[s.cpText, { color: isDark ? '#93C5FD' : '#0062C4' }]} numberOfLines={1}>
                {randomItem} 쿠팡 반품 최저가 보기
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#93C5FD' : '#0062C4'} />
          </Pressable>
        </View>
      </ScrollView>

      {showTop ? (
        <Pressable
          onPress={() => {
            tapLight();
            scrollRef.current?.scrollTo({ y: 0, animated: true });
          }}
          accessibilityLabel="맨 위로"
          style={[s.topFab, { backgroundColor: colors.accent, bottom: 16 }]}
        >
          <Ionicons name="arrow-up" size={20} color={colors.onAccent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: 10,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandName: { fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  regionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    maxWidth: 160,
  },
  regionText: { fontSize: 12.5, fontWeight: '600', letterSpacing: -0.2 },
  hero: { paddingTop: 10, paddingBottom: 6 },
  heroTitle: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
    paddingHorizontal: space.lg,
    marginBottom: 14,
  },
  searchWrap: { paddingHorizontal: space.lg, marginBottom: 12 },
  chipRow: { paddingHorizontal: space.lg, gap: 8, paddingVertical: 2 },
  popChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  popChipText: { fontSize: 13, fontWeight: '600', letterSpacing: -0.2 },
  stripSection: { marginTop: 18 },
  stripHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    marginBottom: 8,
  },
  stripTitle: { fontSize: 14, fontWeight: '700', letterSpacing: -0.3 },
  stripAction: { fontSize: 12.5, fontWeight: '500' },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  recentChipText: { fontSize: 12.5, fontWeight: '500' },
  recentListRow: { paddingHorizontal: space.lg, gap: 10 },
  recentCard: {
    width: 112,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 7,
  },
  recentThumb: { width: '100%', aspectRatio: 1, borderRadius: radius.sm, marginBottom: 6 },
  recentThumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  recentTitle: { fontSize: 12, fontWeight: '500', letterSpacing: -0.2 },
  recentPrice: { fontSize: 13, fontWeight: '800', letterSpacing: -0.3, marginTop: 2 },
  trackPillsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: space.lg,
    marginTop: 18,
  },
  trackPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  trackPillLabel: { fontSize: 13, fontWeight: '600', letterSpacing: -0.2 },
  trackPillCount: { fontSize: 14, fontWeight: '800' },
  dealSection: {
    marginTop: 22,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  dealHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
  },
  dealTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.4 },
  dealSub: { fontSize: 12.5, marginTop: 3 },
  dealActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    marginTop: 12,
    marginBottom: 14,
  },
  rerollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  rerollText: { fontSize: 12.5, fontWeight: '700' },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  moreText: { fontSize: 13, fontWeight: '600' },
  emptyBox: {
    marginHorizontal: space.lg,
    borderRadius: radius.card,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: { fontSize: 13.5 },
  emptyRetry: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill },
  emptyRetryText: { fontSize: 13, fontWeight: '700' },
  cpBanner: {
    marginHorizontal: space.lg,
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cpLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cpDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0074E9' },
  cpText: { fontSize: 13.5, fontWeight: '700', letterSpacing: -0.2, flex: 1 },
  topFab: {
    position: 'absolute',
    right: space.lg,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});
