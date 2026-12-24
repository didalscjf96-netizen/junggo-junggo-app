import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as api from '@/lib/api';
import { analyze, type Analysis } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, radius, space, webNoOutline } from '@/lib/theme';
import { man } from '@/lib/format';
import { Empty } from '@/components/ui';
import { HeroCharacterMark } from '@/components/Icons';
import { ListingGrid, ListingGridSkeleton } from '@/components/ListingCard';

const CATEGORIES = [
  { key: 'hot', label: '인기', query: '아이폰 16' },
  { key: 'iphone', label: '아이폰', query: '아이폰 15' },
  { key: 'macbook', label: '맥북', query: '맥북 에어 M3' },
  { key: 'airpods', label: '에어팟', query: '에어팟 프로 2' },
  { key: 'ipad', label: '아이패드', query: '아이패드 에어' },
  { key: 'nintendo', label: '닌텐도', query: '닌텐도 스위치 OLED' },
  { key: 'camera', label: '카메라', query: '소니 ZV-E10' },
  { key: 'bike', label: '자전거', query: '브롬톤' },
] as const;

type CatKey = (typeof CATEGORIES)[number]['key'];

export default function Home() {
  const insets = useSafeAreaInsets();
  const { settings, models, listings } = useStore();
  const loc = settings.region?.id || null;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CatKey>('hot');
  const [cache, setCache] = useState<Record<string, Analysis>>({});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const reqId = useRef(0);

  const activeCat = CATEGORIES.find((c) => c.key === cat) || CATEGORIES[0];
  const cacheKey = activeCat.key + ':' + (loc || 'all');
  const analysis = cache[cacheKey];

  const fetchFeed = useCallback(
    async (cKey: CatKey, query: string, regionId: string | null, force = false) => {
      const k = cKey + ':' + (regionId || 'all');
      if (!force && cache[k]) {
        setErr(null);
        return;
      }
      const id = ++reqId.current;
      if (force) setRefreshing(true);
      else setLoading(true);
      setErr(null);
      try {
        const res = await api.search(query, regionId);
        if (id !== reqId.current) return;
        const a = analyze(res.items, res.q, { exact: false });
        setCache((prev) => ({ ...prev, [k]: a }));
      } catch (e: any) {
        if (id !== reqId.current) return;
        setErr(e?.message || '매물을 불러오지 못했어요');
      } finally {
        if (id === reqId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [cache],
  );

  useEffect(() => {
    fetchFeed(activeCat.key, activeCat.query, loc, false);
  }, [activeCat.key, loc]);

  const goSearch = () => {
    const v = q.trim();
    if (v) router.push({ pathname: '/search', params: { q: v } });
  };

  const stats = analysis
    ? { median: analysis.median, min: analysis.min, max: analysis.max, count: analysis.count }
    : undefined;

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 36 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchFeed(activeCat.key, activeCat.query, loc, true)}
          tintColor={color.text}
        />
      }
    >
      {/* 상단 지역 선택 바 */}
      <View style={s.topBar}>
        <Pressable
          onPress={() => router.push('/region')}
          style={({ pressed }) => [s.regionPill, pressed && { backgroundColor: color.surfacePressed }]}
        >
          <Ionicons name="location-outline" size={14} color={color.text} />
          <Text style={s.regionText} numberOfLines={1}>{settings.region?.label || '전국'}</Text>
          <Ionicons name="chevron-down" size={13} color={color.textSub} />
        </Pressable>
      </View>

      {/* 미니멀 히어로: 중고중고 워드마크 + 대형 B안 훔쳐보는 캐릭터 */}
      <View style={s.hero}>
        <Text style={s.heroWord}>중고중고</Text>
        <View style={s.heroCharWrap}>
          <HeroCharacterMark width={132} />
        </View>
      </View>

      {/* 선명한 블랙 보더 검색바 */}
      <View style={s.searchWrap}>
        <View style={s.searchBox}>
          <Ionicons name="search-outline" size={19} color={color.text} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={goSearch}
            placeholder="찾는 물건을 검색해 보세요"
            placeholderTextColor={color.textMuted}
            returnKeyType="search"
            style={[s.searchInput, webNoOutline]}
          />
          {q.length > 0 ? (
            <Pressable onPress={() => setQ('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={color.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* 가로 스크롤 카테고리 칩 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chips}
      >
        {CATEGORIES.map((c) => {
          const on = c.key === cat;
          return (
            <Pressable
              key={c.key}
              onPress={() => setCat(c.key)}
              style={[s.chip, on && s.chipOn]}
            >
              <Text style={[s.chipText, on && s.chipTextOn]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 내 추적 빠른 요약 (추적 중인 항목이 있을 때만 컴팩트하게 표시) */}
      {models.length > 0 || listings.length > 0 ? (
        <View style={s.quickTrack}>
          <Pressable
            onPress={() => router.push({ pathname: '/track', params: { tab: 'listing' } })}
            style={({ pressed }) => [s.quickPill, pressed && { backgroundColor: color.surfacePressed }]}
          >
            <Ionicons name="heart" size={13} color={color.heart} />
            <Text style={s.quickPillText}>이 매물 추적 {listings.length}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/track', params: { tab: 'model' } })}
            style={({ pressed }) => [s.quickPill, pressed && { backgroundColor: color.surfacePressed }]}
          >
            <Ionicons name="pulse-outline" size={14} color={color.text} />
            <Text style={s.quickPillText}>관심 시세 {models.length}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* 쿠팡 반품마켓 바로가기 배너 */}
      <Pressable
        onPress={() =>
          router.push({ pathname: '/search', params: { q: activeCat.query, tab: '쿠팡 반품' } })
        }
        style={({ pressed }) => [s.cpBanner, pressed && { opacity: 0.86 }]}
      >
        <View style={{ flex: 1 }}>
          <View style={s.cpBannerHead}>
            <Text style={s.cpBannerTitle}>쿠팡 반품마켓</Text>
            <Text style={s.cpBannerTag}>반품·미개봉</Text>
          </View>
          <Text style={s.cpBannerSub} numberOfLines={1}>
            ‘{activeCat.query}’ 쿠팡 반품 특가도 함께 비교해 보세요
          </Text>
        </View>
        <View style={s.cpBannerBtn}>
          <Text style={s.cpBannerBtnText}>보기</Text>
          <Ionicons name="chevron-forward" size={13} color="#FFFFFF" />
        </View>
      </Pressable>

      {/* 섹션 헤더 & 한 줄 시세 요약 */}
      <View style={s.feedHead}>
        <View style={{ flex: 1 }}>
          <View style={s.feedTitleRow}>
            <Text style={s.feedTitle}>{activeCat.query}</Text>
            <Text style={s.feedSubTag}>낮은 가격순</Text>
          </View>
          {analysis && analysis.count > 0 ? (
            <Text style={s.summaryLine}>
              시세 <Text style={s.summaryBold}>{man(analysis.median)}원</Text> · 최저{' '}
              <Text style={s.summaryBold}>{man(analysis.min)}원</Text> · {analysis.count}건
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => router.push({ pathname: '/search', params: { q: activeCat.query } })}
          hitSlop={8}
          style={s.moreBtn}
        >
          <Text style={s.moreText}>전체</Text>
          <Ionicons name="chevron-forward" size={14} color={color.textSub} />
        </Pressable>
      </View>

      {/* 실시간 2열 대형 사진 매물 피드 */}
      {loading && !analysis ? (
        <ListingGridSkeleton count={6} />
      ) : err && !analysis ? (
        <Empty
          title="매물을 불러오지 못했어요"
          sub={err}
          action="다시 시도"
          onAction={() => fetchFeed(activeCat.key, activeCat.query, loc, true)}
        />
      ) : analysis && analysis.rows.length > 0 ? (
        <ListingGrid items={analysis.rows.slice(0, 20)} q={activeCat.query} stats={stats} />
      ) : (
        <Empty title="지금 올라온 매물이 없어요" sub="다른 카테고리를 선택하거나 직접 검색해 보세요" />
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space.lg,
    paddingTop: 4,
    paddingBottom: 2,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 0,
  },
  heroWord: {
    fontSize: 30,
    fontWeight: '900',
    color: color.text,
    letterSpacing: -1.1,
    marginBottom: 4,
  },
  heroCharWrap: {
    marginBottom: -4,
    overflow: 'hidden',
  },
  regionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
    maxWidth: 140,
  },
  regionText: { fontSize: 12.5, fontWeight: '600', color: color.text },
  searchWrap: { paddingHorizontal: space.lg, marginTop: 0 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    backgroundColor: color.bg,
  },
  searchInput: { flex: 1, fontSize: 15, color: color.text, height: '100%' },
  chips: { paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: 6, gap: 7 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  chipOn: { backgroundColor: color.text, borderColor: color.text },
  chipText: { fontSize: 13.5, fontWeight: '600', color: '#374151', letterSpacing: -0.2 },
  chipTextOn: { color: '#FFFFFF', fontWeight: '700' },
  quickTrack: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: space.lg,
    marginTop: 10,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
  },
  quickPillText: { fontSize: 12, fontWeight: '600', color: color.text },
  feedHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingTop: 16,
    paddingBottom: 12,
  },
  feedTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  feedTitle: { fontSize: 17, fontWeight: '800', color: color.text, letterSpacing: -0.4 },
  feedSubTag: {
    fontSize: 11,
    fontWeight: '600',
    color: color.textSub,
    backgroundColor: color.surface,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  summaryLine: { fontSize: 12.5, color: color.textSub, marginTop: 4 },
  summaryBold: { fontWeight: '700', color: color.text },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 2 },
  moreText: { fontSize: 13, fontWeight: '600', color: color.textSub },
  cpBanner: {
    marginHorizontal: space.lg,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    backgroundColor: color.bg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cpBannerHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  cpBannerTitle: { fontSize: 14.5, fontWeight: '800', color: color.text, letterSpacing: -0.3 },
  cpBannerTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: color.text,
    backgroundColor: color.surface,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  cpBannerSub: { fontSize: 12.5, color: color.textSub },
  cpBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: color.text,
  },
  cpBannerBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
});
