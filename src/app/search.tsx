import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as api from '@/lib/api';
import { analyze } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, radius, size, space, weight } from "@/lib/theme";
import { man, won } from '@/lib/format';
import { Button, Card, Empty, Icon, ListItem, Option, Sheet, SwitchItem, T } from '@/components/ui';
import { ListingRow } from '@/components/ListingRow';

const SITES = ['전체', '번개장터', '중고나라', '당근'];
const CONDS: api.Condition[] = ['전체', '미개봉·새상품', 'S급·거의새것', '일반'];

export default function Search() {
  const { q } = useLocalSearchParams<{ q: string }>();
  const { settings, models } = useStore();
  const loc = settings.region?.id || null;
  const [data, setData] = useState<api.SearchResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [site, setSite] = useState('전체');
  const [cond, setCond] = useState<api.Condition>('전체');
  const [variants, setVariants] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [sheet, setSheet] = useState(false);

  const load = () => { setErr(null); setData(null); api.search(String(q || ''), loc).then(setData).catch((e) => setErr(e.message)); };
  useEffect(load, [q, loc]);

  const all = useMemo(() => (data ? analyze(data.items, data.q, { exact: !variants }) : null), [data, variants]);
  const a = useMemo(() => (data ? analyze(data.items, data.q, { exact: !variants, cond, site, localOnly: localOnly && !!data.loc }) : null), [data, variants, cond, site, localOnly]);
  const tracked = models.find((m) => m.q === (data?.q || q));
  const nFilters = (site !== '전체' ? 1 : 0) + (cond !== '전체' ? 1 : 0) + (variants ? 1 : 0) + (localOnly ? 1 : 0);

  const header = data && all && a ? (
    <View>
      <View style={s.pad}>
        <T v="h2">{data.q}</T>
        <Card style={{ marginTop: space.lg }}>
          <T v="caption">지금 시세</T>
          <T v="title" style={{ marginTop: space.xs }}>{won(all.median)}</T>
          <T v="caption" style={{ marginTop: space.xs }}>
            최저 <T v="caption" style={{ color: color.text, fontWeight: weight.bold }}>{won(all.min)}</T> · 매물 {all.count}건{data.loc ? ' · ' + data.loc.label : ''}
          </T>
          <View style={{ marginTop: space.lg }}>
            <Button
              label={tracked ? '추적 중 · 시세 보기' : '시세 추적하기'}
              icon={tracked ? 'pulse-outline' : 'notifications-outline'}
              kind={tracked ? 'secondary' : 'primary'}
              onPress={() => (tracked ? router.push('/model/' + tracked.id) : router.push({ pathname: '/track/new', params: { q: data.q } }))}
            />
          </View>
        </Card>
      </View>
      <View style={s.bar}>
        <T v="caption">낮은 가격순 · {a.count}건</T>
        <Pressable onPress={() => setSheet(true)} style={s.filterBtn} hitSlop={space.sm}>
          <Icon name="options-outline" size={size.iconSm} tint={nFilters ? color.accent : color.textSub} />
          <T v="caption" style={{ color: nFilters ? color.accent : color.textSub, fontWeight: weight.medium }}>필터{nFilters ? ' ' + nFilters : ''}</T>
        </Pressable>
      </View>
    </View>
  ) : null;

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: '' }} />
      {err ? (
        <Empty title="검색에 실패했어요" sub={err} action="다시 시도" onAction={load} />
      ) : !data ? (
        <View style={s.loading}>
          <ActivityIndicator color={color.accent} />
          <T v="body2" sub style={{ marginTop: space.lg }}>세 마켓에서 찾는 중이에요</T>
        </View>
      ) : (
        <FlatList
          data={a?.rows || []}
          keyExtractor={(it) => it.url}
          ListHeaderComponent={header ?? undefined}
          renderItem={({ item }) => <ListingRow it={item} q={data.q} />}
          ListEmptyComponent={<Empty title="조건에 맞는 매물이 없어요" sub="필터를 바꿔 보세요." />}
          contentContainerStyle={{ paddingBottom: space.xl * 2 }}
        />
      )}

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="필터">
        <ScrollView>
          <T v="caption" style={s.label}>마켓</T>
          {SITES.map((x) => <Option key={x} label={x} sub={all ? (x === '전체' ? all.count : all.bySite[x] || 0) + '건' : undefined} selected={site === x} onPress={() => setSite(x)} />)}
          <T v="caption" style={s.label}>상태 · 상태별 시세</T>
          {CONDS.map((x) => (
            <Option key={x} label={x} sub={all && x !== '전체' && all.byCond[x].count ? man(all.byCond[x].median) + '원' : undefined} selected={cond === x} onPress={() => setCond(x)} />
          ))}
          <T v="caption" style={s.label}>범위</T>
          <SwitchItem title="다른 모델도 포함" sub="프로·맥스·플러스 같은 다른 모델" value={variants} onChange={setVariants} />
          {data?.loc ? <SwitchItem title="내 지역만" sub={data.loc.label} value={localOnly} onChange={setLocalOnly} /> : null}
          <ListItem title="지역" value={settings.region?.label || '전국'} onPress={() => { setSheet(false); router.push('/region'); }} />
          <View style={[s.pad, { marginTop: space.lg }]}>
            <Button label="결과 보기" onPress={() => setSheet(false)} />
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  pad: { paddingHorizontal: space.xl },
  loading: { alignItems: 'center', marginTop: space.xl * 4 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.sm },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: color.surface },
  label: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xs },
});
