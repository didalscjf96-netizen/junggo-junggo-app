import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as api from '@/lib/api';
import { analyze } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, radius, size, space, weight } from '@/lib/theme';
import { man, won } from '@/lib/format';
import { Button, Empty, Icon, ListItem, Option, Sheet, SwitchItem, T } from '@/components/ui';
import { ListingCard } from '@/components/ListingCard';
import { CoupangReturnFetcher } from '@/components/CoupangReturnFetcher';
import { CoupangReturnSection } from '@/components/CoupangReturnSection';
import type { CoupangReturnItem } from '@/lib/coupang';

const SITES = ['전체', '당근', '번개장터', '중고나라', '쿠팡 반품'];
const P2P_SITES = ['전체', '당근', '번개장터', '중고나라'];
const CONDS: api.Condition[] = ['전체', '미개봉·새상품', 'S급·거의새것', '일반'];

export default function Search() {
  const { q, tab } = useLocalSearchParams<{ q: string; tab?: string }>();
  const { settings, models } = useStore();
  const loc = settings.region?.id || null;
  const [data, setData] = useState<api.SearchResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [site, setSite] = useState(tab === '쿠팡 반품' ? '쿠팡 반품' : '전체');
  const [cond, setCond] = useState<api.Condition>('전체');
  const [variants, setVariants] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [sheet, setSheet] = useState(false);

  // Coupang Return on-device fetch state (kept separate from P2P stats)
  const [cpItems, setCpItems] = useState<CoupangReturnItem[]>([]);
  const [cpLoading, setCpLoading] = useState(false);
  const [cpLoadedQuery, setCpLoadedQuery] = useState('');

  const isCoupang = site === '쿠팡 반품';
  const activeQuery = data?.q || String(q || '');

  useEffect(() => {
    if (tab === '쿠팡 반품') setSite('쿠팡 반품');
  }, [tab]);

  const load = () => {
    setErr(null);
    setData(null);
    setCpItems([]);
    setCpLoadedQuery('');
    api.search(String(q || ''), loc).then(setData).catch((e) => setErr(e.message));
  };
  useEffect(load, [q, loc]);

  useEffect(() => {
    if (isCoupang && activeQuery.trim() && cpLoadedQuery !== activeQuery) {
      setCpLoading(true);
      setCpItems([]);
    }
  }, [isCoupang, activeQuery, cpLoadedQuery]);

  const handleCpResult = useCallback(
    (items: CoupangReturnItem[]) => {
      setCpItems(items);
      setCpLoading(false);
      setCpLoadedQuery(activeQuery);
    },
    [activeQuery],
  );

  // P2P 3-platform stats stay 100% pure
  const all = useMemo(() => (data ? analyze(data.items, data.q, { exact: !variants }) : null), [data, variants]);
  const a = useMemo(
    () =>
      data
        ? analyze(data.items, data.q, {
            exact: !variants,
            cond,
            site: isCoupang ? '전체' : site,
            localOnly: localOnly && !!data.loc,
          })
        : null,
    [data, variants, cond, site, isCoupang, localOnly],
  );
  const tracked = models.find((m) => m.q === (data?.q || q));
  const nFilters = (!isCoupang && site !== '전체' ? 1 : 0) + (cond !== '전체' ? 1 : 0) + (variants ? 1 : 0) + (localOnly ? 1 : 0);

  const stats = all ? { median: all.median, min: all.min, max: all.max, count: all.count } : undefined;

  const header =
    data && all && a ? (
      <View style={s.headerWrap}>
        {/* 모노크롬 시세 요약 바 (중고 3사 순수 시세) */}
        <View style={s.summaryCard}>
          <View style={s.summaryCols}>
            <View style={s.summaryCol}>
              <Text style={s.sumLabel}>현재 시세</Text>
              <Text style={s.sumVal}>{all.median ? man(all.median) + '원' : '-'}</Text>
            </View>
            <View style={s.sumDivider} />
            <View style={s.summaryCol}>
              <Text style={s.sumLabel}>최저가</Text>
              <Text style={s.sumVal}>{all.min ? man(all.min) + '원' : '-'}</Text>
            </View>
            <View style={s.sumDivider} />
            <View style={s.summaryCol}>
              <Text style={s.sumLabel}>매물</Text>
              <Text style={s.sumVal}>{all.count}건</Text>
            </View>
          </View>

          <Pressable
            onPress={() =>
              tracked
                ? router.push('/model/' + tracked.id)
                : router.push({ pathname: '/track/new', params: { q: data.q } })
            }
            style={({ pressed }) => [
              s.trackBtn,
              tracked && s.trackBtnOutline,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={tracked ? 'pulse-outline' : 'notifications-outline'}
              size={15}
              color={tracked ? color.text : '#FFFFFF'}
            />
            <Text style={[s.trackBtnText, tracked && { color: color.text }]}>
              {tracked ? '추적 중 · 시세 그래프 보기' : '이 모델 시세 추적하기'}
            </Text>
          </Pressable>
        </View>

        {/* 마켓 빠른 필터 + 상세 필터 */}
        <View style={s.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.siteChips}>
            {SITES.map((x) => {
              const on = site === x;
              return (
                <Pressable key={x} onPress={() => setSite(x)} style={[s.siteChip, on && s.siteChipOn]}>
                  <Text style={[s.siteChipText, on && s.siteChipTextOn]}>{x}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {!isCoupang ? (
            <Pressable onPress={() => setSheet(true)} style={[s.filterBtn, nFilters > 0 && s.filterBtnOn]} hitSlop={space.sm}>
              <Icon name="options-outline" size={16} tint={nFilters ? '#FFFFFF' : color.text} />
              <Text style={[s.filterText, nFilters > 0 && { color: '#FFFFFF' }]}>필터{nFilters ? ' ' + nFilters : ''}</Text>
            </Pressable>
          ) : null}
        </View>

        {!isCoupang ? (
          <View style={s.sortLine}>
            <Text style={s.sortText}>
              낮은 가격순 · {a.count}건{data.loc ? ' · ' + data.loc.label : ''}
            </Text>
          </View>
        ) : null}
      </View>
    ) : null;

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: String(q || '검색') }} />
      <CoupangReturnFetcher
        active={isCoupang && cpLoading && !!activeQuery.trim()}
        query={activeQuery}
        onResult={handleCpResult}
      />

      {err ? (
        <Empty title="검색에 실패했어요" sub={err} action="다시 시도" onAction={load} />
      ) : !data ? (
        <View style={s.loading}>
          <ActivityIndicator color={color.text} />
          <T v="body2" sub style={{ marginTop: space.lg }}>당근 · 번개장터 · 중고나라에서 찾는 중이에요</T>
        </View>
      ) : isCoupang ? (
        <ScrollView contentContainerStyle={{ paddingBottom: space.xl * 2 }}>
          {header}
          <CoupangReturnSection
            query={data.q}
            items={cpItems}
            loading={cpLoading}
            onSelectCategory={(catQ) =>
              router.replace({ pathname: '/search', params: { q: catQ, tab: '쿠팡 반품' } })
            }
          />
        </ScrollView>
      ) : (
        <FlatList
          data={a?.rows || []}
          numColumns={2}
          keyExtractor={(it) => it.url}
          ListHeaderComponent={header ?? undefined}
          columnWrapperStyle={s.colWrap}
          renderItem={({ item }) => (
            <View style={s.gridCell}>
              <ListingCard it={item} q={data.q} stats={stats} />
            </View>
          )}
          ListEmptyComponent={<Empty title="조건에 맞는 매물이 없어요" sub="필터를 바꿔 보세요" />}
          contentContainerStyle={{ paddingBottom: space.xl * 2 }}
        />
      )}

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="필터">
        <ScrollView>
          <T v="caption" style={s.label}>마켓</T>
          {P2P_SITES.map((x) => (
            <Option
              key={x}
              label={x}
              sub={all ? (x === '전체' ? all.count : all.bySite[x] || 0) + '건' : undefined}
              selected={site === x}
              onPress={() => setSite(x)}
            />
          ))}
          <T v="caption" style={s.label}>상태 · 상태별 시세</T>
          {CONDS.map((x) => (
            <Option
              key={x}
              label={x}
              sub={all && x !== '전체' && all.byCond[x].count ? man(all.byCond[x].median) + '원' : undefined}
              selected={cond === x}
              onPress={() => setCond(x)}
            />
          ))}
          <T v="caption" style={s.label}>범위</T>
          <SwitchItem title="다른 모델도 포함" sub="프로·맥스·플러스 같은 다른 모델" value={variants} onChange={setVariants} />
          {data?.loc ? <SwitchItem title="내 지역만" sub={data.loc.label} value={localOnly} onChange={setLocalOnly} /> : null}
          <ListItem
            title="지역"
            value={settings.region?.label || '전국'}
            onPress={() => {
              setSheet(false);
              router.push('/region');
            }}
          />
          <View style={{ paddingHorizontal: space.xl, marginTop: space.lg }}>
            <Button label="결과 보기" onPress={() => setSheet(false)} />
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  loading: { alignItems: 'center', marginTop: space.xl * 4 },
  headerWrap: { paddingBottom: 12 },
  summaryCard: {
    marginHorizontal: space.lg,
    marginTop: 8,
    padding: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  summaryCols: { flexDirection: 'row', alignItems: 'center' },
  summaryCol: { flex: 1, alignItems: 'center', gap: 3 },
  sumLabel: { fontSize: 11.5, color: color.textSub },
  sumVal: { fontSize: 16, fontWeight: '800', color: color.text, letterSpacing: -0.4 },
  sumDivider: { width: 1, height: 28, backgroundColor: color.line },
  trackBtn: {
    marginTop: 12,
    height: 40,
    borderRadius: radius.sm + 2,
    backgroundColor: color.text,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trackBtnOutline: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  trackBtnText: { fontSize: 13.5, fontWeight: '700', color: '#FFFFFF' },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.lg,
    marginTop: 14,
    gap: 8,
  },
  siteChips: { gap: 6, paddingRight: 4 },
  siteChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  siteChipOn: { backgroundColor: color.text, borderColor: color.text },
  siteChipText: { fontSize: 12.5, fontWeight: '600', color: color.textSub },
  siteChipTextOn: { color: '#FFFFFF', fontWeight: '700' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  filterBtnOn: { backgroundColor: color.text, borderColor: color.text },
  filterText: { fontSize: 12.5, fontWeight: '600', color: color.text },
  sortLine: { paddingHorizontal: space.lg, paddingTop: 12 },
  sortText: { fontSize: 12, color: color.textSub },
  colWrap: { paddingHorizontal: space.lg, gap: 12, marginBottom: 20 },
  gridCell: { flex: 1 },
  label: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xs },
});
