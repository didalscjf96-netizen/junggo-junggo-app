import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useStore } from '@/lib/store';
import type { HistoryPoint } from '@/lib/api';
import { color, space } from '@/lib/theme';
import { ago, md, won } from '@/lib/format';
import { Button, Card, Delta, Empty, ListItem, SectionHeader, Segmented, T } from '@/components/ui';
import { PriceChart } from '@/components/Chart';
import { ListingGrid } from '@/components/ListingCard';

type P = '7' | '30' | '90' | '0';

export default function ModelDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { models, modelState, localHistory, historyFor, refreshModel, refreshing, removeModel } = useStore();
  const m = models.find((x) => x.id === id);
  const st = m ? modelState[m.id] : undefined;
  const [hist, setHist] = useState<HistoryPoint[]>([]);
  const [period, setPeriod] = useState<P>('30');
  const [sel, setSel] = useState<HistoryPoint | null>(null);

  useEffect(() => { if (m) historyFor(m.id).then(setHist); }, [m?.id, localHistory[String(id)]?.length]);
  useEffect(() => { if (m && (!st || Date.now() - st.at > 10 * 60 * 1000)) refreshModel(m.id); }, [m?.id]);

  const pts = useMemo(() => (period !== '0' ? hist.filter((p) => p.t >= Date.now() - +period * 86400000) : hist), [hist, period]);
  if (!m) return <Empty title="추적 항목을 찾을 수 없어요" />;

  const shown = sel || pts[pts.length - 1];
  const value = sel ? sel.median : st?.median || shown?.median || 0;
  const allRows = st?.rows || [];
  const newRows = allRows.filter((r) => st?.newUrls.includes(r.url));
  const cheapRows = allRows.filter((r) => !st?.newUrls.includes(r.url)).slice(0, 12);
  const maxPrice = allRows.length ? Math.max(...allRows.map((r) => r.price)) : st?.median || 0;
  const stats = st && st.median ? { median: st.median, min: st.min, max: maxPrice, count: st.count } : undefined;

  const del = () => {
    const go = () => { removeModel(m.id); router.back(); };
    if (Platform.OS === 'web') go();
    else Alert.alert('추적을 그만할까요?', m.q, [{ text: '취소', style: 'cancel' }, { text: '삭제', style: 'destructive', onPress: go }]);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: space.xl * 2 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refreshModel(m.id)} tintColor={color.text} />}>
      <Stack.Screen options={{ title: '' }} />
      <View style={s.pad}>
        <T v="body2" sub>{m.q}</T>
        <T v="title" style={{ marginTop: space.xs }}>{value ? won(value) : '-'}</T>
        <View style={s.line}>
          {sel ? <T v="caption">{md(sel.t)} 시세</T> : pts.length > 1 ? <Delta now={pts[pts.length - 1].median} prev={pts[0].median} won /> : null}
          <T v="caption">{sel ? '최저 ' + won(sel.min) + ' · ' + sel.count + '건' : '최저 ' + won(st?.min) + ' · ' + (st?.count ?? 0) + '건'}</T>
        </View>
      </View>

      <View style={[s.pad, { marginTop: space.xl }]}>
        {pts.length ? <PriceChart points={pts} target={m.target} onSelect={setSel} /> : <Empty title="시세 기록을 모으는 중이에요" sub="확인할 때마다 시세를 기록해 그래프로 보여 드려요." />}
        <View style={{ marginTop: space.lg }}>
          <Segmented<P> items={[{ key: '7', label: '1주' }, { key: '30', label: '1개월' }, { key: '90', label: '3개월' }, { key: '0', label: '전체' }]} value={period} onChange={(k) => { setPeriod(k); setSel(null); }} />
        </View>
      </View>

      <SectionHeader title="알림 조건" action="수정" onAction={() => router.push({ pathname: '/track/new', params: { id: m.id } })} />
      <View style={s.pad}>
        <Card style={{ paddingHorizontal: 0, paddingVertical: space.xs }}>
          <ListItem title="목표가" value={m.target ? won(m.target) + ' 이하' : '없음'} />
          <ListItem title="시세보다 싸면" value={m.dropPct ? m.dropPct + '% 이상 쌀 때' : '끔'} />
          <ListItem title="범위" value={[m.locLabel || '전국', m.cond === '전체' ? null : m.cond, m.exact ? '정확한 모델' : null].filter(Boolean).join(' · ')} />
        </Card>
      </View>

      {newRows.length ? (
        <>
          <SectionHeader title={'새 매물 ' + newRows.length} />
          <ListingGrid items={newRows} q={m.q} stats={stats} newUrls={st?.newUrls} />
        </>
      ) : null}

      <SectionHeader title="지금 싼 매물" />
      {cheapRows.length ? (
        <ListingGrid items={cheapRows} q={m.q} stats={stats} />
      ) : (
        <Empty title={refreshing ? '확인 중이에요' : '매물이 없어요'} />
      )}

      <T v="caption" muted style={[s.pad, { marginTop: space.lg }]}>{st ? ago(st.at) + ' 확인' : ''}</T>
      <View style={[s.pad, { marginTop: space.lg }]}>
        <Button label="추적 그만하기" kind="text" onPress={del} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  pad: { paddingHorizontal: space.xl },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
});
