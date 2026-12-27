import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as api from '@/lib/api';
import { analyze, type StatusFilter } from '@/lib/market';
import { useStore } from '@/lib/store';
import { radius, space, useTheme, webNoOutline, type ThemeColors } from '@/lib/theme';
import { man } from '@/lib/format';
import { tapLight, tapSelect } from '@/lib/haptics';
import { Button, Empty, Option, Sheet, SwitchItem, T } from '@/components/ui';
import { ListingCard } from '@/components/ListingCard';
import { CoupangReturnSection } from '@/components/CoupangReturnSection';
import { fetchCoupangReturns, type CoupangReturnResponse } from '@/lib/coupang';

const SITES = ['전체', '당근', '번개장터', '중고나라', '쿠팡 반품'];
const P2P_SITES = ['전체', '당근', '번개장터', '중고나라'];
const CONDS: api.Condition[] = ['전체', '미개봉·새상품', 'S급·거의새것', '일반'];
const STATUS_OPTS: StatusFilter[] = ['판매중만', '전체', '예약중', '판매완료'];

/** 검색 결과 화면 상단: 뒤로가기 + 바로 다시 검색할 수 있는 입력창 */
function ResultsSearchHeader({
  value,
  onChangeText,
  onSubmit,
  onClear,
  colors,
}: {
  value: string;
  onChangeText: (t: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  colors: ThemeColors;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[hs.wrap, { paddingTop: insets.top, backgroundColor: colors.bg }]}>
      <View style={hs.row}>
        <Pressable
          onPress={() => {
            tapLight();
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          style={({ pressed }) => [hs.back, pressed && { opacity: 0.5 }]}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <View style={[hs.pill, { backgroundColor: colors.accentSoft }]}>
          <Pressable onPress={onSubmit} hitSlop={6} accessibilityRole="button" accessibilityLabel="검색">
            <Ionicons name="search-outline" size={18} color={colors.textSub} />
          </Pressable>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmit}
            returnKeyType="search"
            clearButtonMode="never"
            autoCorrect={false}
            autoCapitalize="none"
            placeholder="찾는 물건을 검색해 보세요"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="검색어 입력"
            style={[hs.input, { color: colors.text }, webNoOutline]}
          />
          {value.length > 0 ? (
            <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button" accessibilityLabel="지우기">
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const hs = StyleSheet.create({
  wrap: { width: '100%' },
  row: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: space.lg,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  pill: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
    paddingVertical: 0,
  },
});

export default function Search() {
  const { q, tab } = useLocalSearchParams<{ q: string; tab?: string }>();
  const {
    settings,
    models,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    showToast,
  } = useStore();
  const { colors } = useTheme();
  const listRef = useRef<FlatList>(null);
  const cpScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // 결과 화면 상단 검색창 (현재 검색어로 시작)
  const [draft, setDraft] = useState(String(q || '').trim());

  const loc = settings.region?.id || null;
  const [data, setData] = useState<api.SearchResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showTop, setShowTop] = useState(false);

  // Filters
  const [site, setSite] = useState(tab === '쿠팡 반품' ? '쿠팡 반품' : '전체');
  const [cond, setCond] = useState<api.Condition>('전체');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('판매중만');
  const [excludeJunk, setExcludeJunk] = useState(true);
  const [minMan, setMinMan] = useState('');
  const [maxMan, setMaxMan] = useState('');
  const [variants, setVariants] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [sheet, setSheet] = useState(false);

  const [cpResult, setCpResult] = useState<CoupangReturnResponse | null>(null);
  const [cpLoading, setCpLoading] = useState(false);
  const cpSeq = useRef(0);

  const isCoupang = site === '쿠팡 반품';
  const queryStr = String(q || '').trim();

  useEffect(() => {
    if (tab === '쿠팡 반품') setSite('쿠팡 반품');
  }, [tab]);

  useEffect(() => {
    if (queryStr) addRecentSearch(queryStr);
  }, [queryStr, addRecentSearch]);

  // 다른 경로(최근 검색어·쿠팡 카테고리 등)로 검색어가 바뀌면 입력창도 맞춰요
  const [syncedQuery, setSyncedQuery] = useState(queryStr);
  if (syncedQuery !== queryStr) {
    setSyncedQuery(queryStr);
    setDraft(queryStr);
  }

  const scrollTop = () => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    cpScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const submitDraft = () => {
    const next = draft.trim();
    Keyboard.dismiss();
    if (!next) {
      setDraft(queryStr);
      return;
    }
    setDraft(next);
    if (next === queryStr) {
      // 같은 검색어면 새로 불러와서 새로고침해요
      scrollTop();
      setShowTop(false);
      load(true);
      return;
    }
    router.setParams({ q: next });
  };

  // 화면 안에서 쓰는 <Stack.Screen options>는 객체만 받아요 (함수형은 무시됨)
  const headerOptions = {
    header: () => (
      <ResultsSearchHeader
        value={draft}
        onChangeText={setDraft}
        onSubmit={submitDraft}
        onClear={() => setDraft('')}
        colors={colors}
      />
    ),
  };

  const load = async (isPull = false) => {
    if (!queryStr) {
      setData(null);
      setErr(null);
      return;
    }
    setErr(null);
    if (isPull) setRefreshing(true);
    else setData(null);
    setCpResult(null);

    const seq = ++cpSeq.current;
    setCpLoading(true);
    fetchCoupangReturns(queryStr).then((r) => {
      if (seq !== cpSeq.current) return;
      setCpResult(r);
      setCpLoading(false);
    });

    try {
      const res = await api.search(queryStr, loc);
      if (seq !== cpSeq.current) return; // 더 새로운 검색이 시작됐으면 이전 결과는 버려요
      setData(res);
    } catch (e: any) {
      if (seq !== cpSeq.current) return;
      setErr(e?.message || '검색에 실패했어요');
    } finally {
      if (isPull && seq === cpSeq.current) setRefreshing(false);
    }
  };

  useEffect(() => {
    scrollTop();
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryStr, loc]);

  const minPrice = useMemo(() => {
    const n = parseFloat(minMan.replace(/[^d.]/g, ''));
    return Number.isFinite(n) && n > 0 ? Math.round(n * 10000) : undefined;
  }, [minMan]);

  const maxPrice = useMemo(() => {
    const n = parseFloat(maxMan.replace(/[^d.]/g, ''));
    return Number.isFinite(n) && n > 0 ? Math.round(n * 10000) : undefined;
  }, [maxMan]);

  const all = useMemo(
    () => (data ? analyze(data.items, data.q, { exact: !variants, excludeJunk, statusFilter }) : null),
    [data, variants, excludeJunk, statusFilter],
  );

  const a = useMemo(
    () =>
      data
        ? analyze(data.items, data.q, {
            exact: !variants,
            cond,
            site: isCoupang ? '전체' : site,
            localOnly: localOnly && !!data.loc,
            excludeJunk,
            statusFilter,
            minPrice,
            maxPrice,
          })
        : null,
    [data, variants, cond, site, isCoupang, localOnly, excludeJunk, statusFilter, minPrice, maxPrice],
  );

  const tracked = models.find((m) => m.q === (data?.q || queryStr));

  const nFilters =
    (!isCoupang && site !== '전체' ? 1 : 0) +
    (cond !== '전체' ? 1 : 0) +
    (statusFilter !== '판매중만' ? 1 : 0) +
    (!excludeJunk ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (variants ? 1 : 0) +
    (localOnly ? 1 : 0);

  const resetFilters = () => {
    tapLight();
    setSite('전체');
    setCond('전체');
    setStatusFilter('판매중만');
    setExcludeJunk(true);
    setMinMan('');
    setMaxMan('');
    setVariants(false);
    setLocalOnly(false);
  };

  const stats = all ? { median: all.median, min: all.min, max: all.max, count: all.count } : undefined;

  const header =
    data && all && a ? (
      <View style={s.headerWrap}>
        {/* 시세 요약 바 */}
        <View style={[s.summaryCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={s.summaryCols}>
            <View style={s.summaryCol}>
              <Text style={[s.sumLabel, { color: colors.textSub }]}>현재 시세</Text>
              <Text style={[s.sumVal, { color: colors.text }]}>{all.median ? man(all.median) + '원' : '-'}</Text>
            </View>
            <View style={[s.sumDivider, { backgroundColor: colors.line }]} />
            <View style={s.summaryCol}>
              <Text style={[s.sumLabel, { color: colors.textSub }]}>최저가</Text>
              <Text style={[s.sumVal, { color: colors.text }]}>{all.min ? man(all.min) + '원' : '-'}</Text>
            </View>
            <View style={[s.sumDivider, { backgroundColor: colors.line }]} />
            <View style={s.summaryCol}>
              <Text style={[s.sumLabel, { color: colors.textSub }]}>매물</Text>
              <Text style={[s.sumVal, { color: colors.text }]}>{all.count}건</Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              tapLight();
              if (tracked) router.push('/model/' + tracked.id);
              else router.push({ pathname: '/track/new', params: { q: data.q } });
            }}
            style={({ pressed }) => [
              s.trackBtn,
              { backgroundColor: tracked ? colors.bg : colors.accent, borderColor: colors.line },
              tracked && { borderWidth: 1 },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={tracked ? 'pulse-outline' : 'notifications-outline'}
              size={15}
              color={tracked ? colors.text : colors.onAccent}
            />
            <Text style={[s.trackBtnText, { color: tracked ? colors.text : colors.onAccent }]}>
              {tracked ? '추적 중 · 시세 그래프 보기' : '이 모델 시세 추적하기'}
            </Text>
          </Pressable>
        </View>

        {/* 마켓 빠른 필터 + 상세 필터 버튼 */}
        <View style={s.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.siteChips}>
            {SITES.map((x) => {
              const on = site === x;
              return (
                <Pressable
                  key={x}
                  onPress={() => { tapSelect(); setSite(x); }}
                  style={[
                    s.siteChip,
                    { backgroundColor: on ? colors.accent : colors.surface, borderColor: on ? colors.accent : colors.line },
                  ]}
                >
                  <Text style={[s.siteChipText, { color: on ? colors.onAccent : colors.textSub }]}>
                    {x === '쿠팡 반품' && cpResult && !cpLoading ? x + ' ' + cpResult.items.length : x}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {!isCoupang ? (
            <Pressable
              onPress={() => { tapLight(); setSheet(true); }}
              style={[
                s.filterBtn,
                {
                  backgroundColor: nFilters > 0 ? colors.accent : colors.surface,
                  borderColor: nFilters > 0 ? colors.accent : colors.line,
                },
              ]}
              hitSlop={space.sm}
            >
              <Ionicons name="options-outline" size={16} color={nFilters > 0 ? colors.onAccent : colors.text} />
              {nFilters > 0 ? (
                <Text style={[s.filterBadge, { color: colors.onAccent }]}>{nFilters}</Text>
              ) : null}
            </Pressable>
          ) : null}
        </View>

        {/* 빠른 토글 칩 (판매중만 / 잡글 제외 / 가격대 표시) */}
        {!isCoupang ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.quickRow}>
            <Pressable
              onPress={() => {
                tapSelect();
                setStatusFilter((prev) => (prev === '판매중만' ? '전체' : '판매중만'));
              }}
              style={[
                s.quickChip,
                {
                  backgroundColor: statusFilter === '판매중만' ? colors.accentSoft : colors.bg,
                  borderColor: statusFilter === '판매중만' ? colors.text : colors.line,
                },
              ]}
            >
              <Text style={[s.quickChipText, { color: colors.text }]}>
                {statusFilter === '판매중만' ? '✓ 판매중만' : '상태: ' + statusFilter}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                tapSelect();
                setExcludeJunk((prev) => !prev);
              }}
              style={[
                s.quickChip,
                {
                  backgroundColor: excludeJunk ? colors.accentSoft : colors.bg,
                  borderColor: excludeJunk ? colors.text : colors.line,
                },
              ]}
            >
              <Text style={[s.quickChipText, { color: colors.text }]}>
                {excludeJunk ? '✓ 잡글·액세서리 제외' : '잡글 포함 중'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => { tapLight(); setSheet(true); }}
              style={[
                s.quickChip,
                {
                  backgroundColor: minPrice || maxPrice ? colors.accentSoft : colors.bg,
                  borderColor: minPrice || maxPrice ? colors.text : colors.line,
                },
              ]}
            >
              <Text style={[s.quickChipText, { color: colors.text }]}>
                {minPrice || maxPrice
                  ? (minMan ? minMan + '만' : '0') + '~' + (maxMan ? maxMan + '만' : '')
                  : '가격대'}
              </Text>
            </Pressable>
          </ScrollView>
        ) : null}

        {!isCoupang ? (
          <View style={s.metaLine}>
            <Text style={[s.metaText, { color: colors.textSub }]}>
              낮은 가격순 · {a.count}건{a.hidden ? ' (잡글 ' + a.hidden + '건 제외)' : ''}
            </Text>
            {nFilters > 0 ? (
              <Pressable onPress={resetFilters} hitSlop={8}>
                <Text style={[s.resetLink, { color: colors.textSub }]}>필터 초기화</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    ) : null;

  if (!queryStr) {
    return (
      <View style={[s.screen, { backgroundColor: colors.bg }]}>
        <Stack.Screen options={headerOptions} />
        <ScrollView contentContainerStyle={s.emptySearchWrap}>
          {recentSearches.length > 0 ? (
            <View>
              <View style={s.recentHead}>
                <T v="body1">최근 검색어</T>
                <Pressable
                  onPress={() => {
                    tapLight();
                    clearRecentSearches();
                    showToast('최근 검색어를 비웠어요');
                  }}
                >
                  <T v="caption">전체 삭제</T>
                </Pressable>
              </View>
              <View style={s.recentGrid}>
                {recentSearches.map((kw) => (
                  <View key={kw} style={[s.recentPill, { backgroundColor: colors.surface, borderColor: colors.line }]}>
                    <Pressable onPress={() => router.replace({ pathname: '/search', params: { q: kw } })}>
                      <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '500' }}>{kw}</Text>
                    </Pressable>
                    <Pressable onPress={() => removeRecentSearch(kw)} hitSlop={6}>
                      <Ionicons name="close" size={14} color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Empty title="검색어를 입력해 보세요" sub="당근·번개장터·중고나라 최저가를 한 번에 찾아드려요" />
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={headerOptions} />

      {isCoupang ? (
        <ScrollView
          ref={cpScrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: space.xxl * 2 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.text} />}
        >
          {header ?? (
            <View style={s.filterRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.siteChips}>
                {SITES.map((x) => {
                  const on = site === x;
                  return (
                    <Pressable
                      key={x}
                      onPress={() => { tapSelect(); setSite(x); }}
                      style={[
                        s.siteChip,
                        { backgroundColor: on ? colors.accent : colors.surface, borderColor: on ? colors.accent : colors.line },
                      ]}
                    >
                      <Text style={[s.siteChipText, { color: on ? colors.onAccent : colors.textSub }]}>
                        {x === '쿠팡 반품' && cpResult && !cpLoading ? x + ' ' + cpResult.items.length : x}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
          <CoupangReturnSection
            query={data?.q || queryStr}
            result={cpResult}
            loading={cpLoading}
            onSelectCategory={(kw) => router.replace({ pathname: '/search', params: { q: kw, tab: '쿠팡 반품' } })}
          />
        </ScrollView>
      ) : err ? (
        <Empty title="검색 결과를 불러오지 못했어요" sub={err} action="다시 시도" onAction={() => load(false)} />
      ) : !data || !a ? (
        <View style={s.center}>
          <ActivityIndicator color={colors.text} />
          <T v="caption" style={{ marginTop: space.md }}>
            당근·번개장터·중고나라 최저가를 모으고 있어요
          </T>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={a.rows}
          keyExtractor={(item, idx) => item.url + '-' + idx}
          numColumns={2}
          columnWrapperStyle={s.colWrap}
          contentContainerStyle={{ paddingBottom: space.xxl * 2 }}
          ListHeaderComponent={header ?? undefined}
          ListEmptyComponent={
            <Empty
              title="조건에 맞는 매물이 없어요"
              sub="가격대나 필터 조건을 조금 넓혀 보세요"
              action={nFilters > 0 ? '필터 초기화' : undefined}
              onAction={nFilters > 0 ? resetFilters : undefined}
            />
          }
          onScroll={(e) => setShowTop(e.nativeEvent.contentOffset.y > 400)}
          scrollEventThrottle={100}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.text} />}
          renderItem={({ item }) => (
            <View style={s.cell}>
              <ListingCard it={item} q={data.q} stats={stats} />
            </View>
          )}
        />
      )}

      {showTop && !isCoupang ? (
        <Pressable
          onPress={() => {
            tapLight();
            listRef.current?.scrollToOffset({ offset: 0, animated: true });
          }}
          accessibilityLabel="맨 위로"
          style={[s.topFab, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="arrow-up" size={20} color={colors.onAccent} />
        </Pressable>
      ) : null}

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="검색 필터">
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: space.lg }}>
          {/* 가격대 필터 */}
          <View style={s.sheetSec}>
            <T v="caption" style={{ fontWeight: '700', marginBottom: 8 }}>가격대 (만원)</T>
            <View style={s.priceRow}>
              <TextInput
                value={minMan}
                onChangeText={setMinMan}
                keyboardType="numeric"
                placeholder="최소 만원"
                placeholderTextColor={colors.textMuted}
                style={[s.priceInput, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }, webNoOutline]}
              />
              <Text style={{ color: colors.textSub, fontWeight: '600' }}>~</Text>
              <TextInput
                value={maxMan}
                onChangeText={setMaxMan}
                keyboardType="numeric"
                placeholder="최대 만원"
                placeholderTextColor={colors.textMuted}
                style={[s.priceInput, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }, webNoOutline]}
              />
            </View>
          </View>

          {/* 거래 상태 */}
          <View style={s.sheetSec}>
            <T v="caption" style={{ fontWeight: '700', marginBottom: 8 }}>거래 상태</T>
            <View style={s.pillWrap}>
              {STATUS_OPTS.map((st) => {
                const on = statusFilter === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => { tapSelect(); setStatusFilter(st); }}
                    style={[
                      s.sheetPill,
                      {
                        backgroundColor: on ? colors.accent : colors.surface,
                        borderColor: on ? colors.accent : colors.line,
                      },
                    ]}
                  >
                    <Text style={[s.sheetPillText, { color: on ? colors.onAccent : colors.text }]}>{st}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 잡글·액세서리 제외 */}
          <SwitchItem
            title="잡글·액세서리 제외"
            sub="케이스·필름·리그킷·~용 부속품과 구매글을 숨겨요"
            value={excludeJunk}
            onChange={setExcludeJunk}
          />
          <SwitchItem
            title="다른 모델 포함"
            sub="프로·맥스·플러스 등 변형 모델도 같이 봐요"
            value={variants}
            onChange={setVariants}
          />
          {data?.loc ? (
            <SwitchItem
              title={'내 지역만 보기 (' + data.loc.label + ')'}
              value={localOnly}
              onChange={setLocalOnly}
            />
          ) : null}

          <View style={[s.sheetSec, { paddingBottom: 0 }]}>
            <T v="caption" style={{ fontWeight: '700', marginBottom: 4 }}>제품 상태</T>
          </View>
          {CONDS.map((c) => (
            <Option key={c} label={c} selected={cond === c} onPress={() => setCond(c)} />
          ))}

          <View style={[s.sheetSec, { paddingBottom: 0 }]}>
            <T v="caption" style={{ fontWeight: '700', marginBottom: 4 }}>마켓</T>
          </View>
          {P2P_SITES.map((x) => (
            <Option key={x} label={x} selected={site === x} onPress={() => setSite(x)} />
          ))}

          <View style={s.sheetBtns}>
            <View style={{ flex: 1 }}>
              <Button label="초기화" kind="outline" onPress={resetFilters} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="적용하기" onPress={() => setSheet(false)} />
            </View>
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  headerWrap: { paddingBottom: 8 },
  summaryCard: {
    marginHorizontal: space.lg,
    marginTop: 8,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  summaryCols: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  summaryCol: { flex: 1, alignItems: 'center' },
  sumDivider: { width: 1, height: 24 },
  sumLabel: { fontSize: 11.5, fontWeight: '500', marginBottom: 3 },
  sumVal: { fontSize: 16, fontWeight: '800', letterSpacing: -0.4 },
  trackBtn: {
    height: 40,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trackBtnText: { fontSize: 13.5, fontWeight: '700', letterSpacing: -0.2 },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingRight: space.lg,
    gap: 8,
  },
  siteChips: { paddingLeft: space.lg, gap: 7 },
  siteChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  siteChipText: { fontSize: 12.5, fontWeight: '700' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  filterBadge: { fontSize: 12, fontWeight: '800' },
  quickRow: { paddingHorizontal: space.lg, gap: 7, marginTop: 9 },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  quickChipText: { fontSize: 12, fontWeight: '600' },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    marginTop: 12,
    marginBottom: 6,
  },
  metaText: { fontSize: 12.5 },
  resetLink: { fontSize: 12.5, fontWeight: '600', textDecorationLine: 'underline' },
  colWrap: { paddingHorizontal: space.lg, gap: 12, marginBottom: 20 },
  cell: { flex: 1 },
  topFab: {
    position: 'absolute',
    right: space.lg,
    bottom: 24,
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
  sheetSec: { paddingHorizontal: space.xl, paddingVertical: space.md },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  priceInput: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  sheetPillText: { fontSize: 13, fontWeight: '600' },
  sheetBtns: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
  },
  emptySearchWrap: { padding: space.xl },
  recentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  recentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 9,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
