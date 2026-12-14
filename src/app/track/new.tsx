import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useStore } from '@/lib/store';
import type { Condition } from '@/lib/api';
import { waitRegion } from '@/lib/pick';
import { color, space } from '@/lib/theme';
import { Button, Field, ListItem, Segmented, SwitchItem, T } from '@/components/ui';
import { won } from '@/lib/format';

type CondKey = 'all' | 'new' | 's' | 'normal';
const COND: Record<CondKey, Condition> = { all: '전체', new: '미개봉·새상품', s: 'S급·거의새것', normal: '일반' };
type DropKey = '0' | '10' | '20' | '30';

export default function TrackNew() {
  const p = useLocalSearchParams<{ q?: string; id?: string }>();
  const { models, addModel, settings } = useStore();
  const ex = p.id ? models.find((m) => m.id === p.id) : undefined;
  const [q, setQ] = useState(ex?.q || p.q || '');
  const [exact, setExact] = useState(ex ? ex.exact : true);
  const [region, setRegion] = useState<{ id: string; label: string } | null>(ex ? (ex.loc ? { id: ex.loc, label: ex.locLabel || '' } : null) : settings.region);
  const [cond, setCond] = useState<CondKey>(((Object.keys(COND) as CondKey[]).find((k) => COND[k] === ex?.cond) || 'all'));
  const [target, setTarget] = useState(ex?.target ? String(ex.target) : '');
  const [drop, setDrop] = useState<DropKey>(String(ex ? ex.dropPct : 20) as DropKey);
  const t = parseInt(target.replace(/[^0-9]/g, ''), 10) || 0;

  const save = () => {
    if (!q.trim()) return;
    const id = addModel({ q: q.trim(), exact, loc: region?.id || null, locLabel: region?.label || null, cond: COND[cond], target: t || null, dropPct: +drop }, ex?.id);
    router.dismiss();
    if (!ex) router.push('/model/' + id);
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: ex ? '알림 조건 수정' : '관심 물건 추적' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl }} keyboardShouldPersistTaps="handled">
        <View style={s.block}>
          <T v="body1">어떤 물건을 찾으세요?</T>
          <View style={s.gap}><Field value={q} onChangeText={setQ} placeholder="예: 아이폰 15 128GB" autoFocus={!q} /></View>
        </View>
        <SwitchItem title="정확한 모델만" sub="프로·맥스처럼 다른 모델은 빼요" value={exact} onChange={setExact} />
        <ListItem title="지역" value={region ? region.label : '전국'} onPress={() => { waitRegion((r) => setRegion(r)); router.push({ pathname: '/region', params: { mode: 'pick' } }); }} />

        <View style={s.block}>
          <T v="body1">상태</T>
          <View style={s.gap}>
            <Segmented<CondKey> items={[{ key: 'all', label: '전체' }, { key: 'new', label: '미개봉' }, { key: 's', label: 'S급' }, { key: 'normal', label: '일반' }]} value={cond} onChange={setCond} />
          </View>
        </View>

        <View style={s.block}>
          <T v="body1">목표가</T>
          <T v="caption">이 가격 이하 매물이 올라오면 바로 알려드려요</T>
          <View style={s.gap}><Field value={target} onChangeText={setTarget} placeholder="예: 600000" keyboardType="number-pad" trailing={<T v="body2" sub>원</T>} /></View>
          {t ? <T v="caption" style={s.gapSm}>{won(t)} 이하</T> : null}
        </View>

        <View style={s.block}>
          <T v="body1">시세보다 싸게 뜨면</T>
          <T v="caption">새 매물이 그때 시세보다 이만큼 싸면 알려드려요</T>
          <View style={s.gap}>
            <Segmented<DropKey> items={[{ key: '0', label: '끄기' }, { key: '10', label: '10%' }, { key: '20', label: '20%' }, { key: '30', label: '30%' }]} value={drop} onChange={setDrop} />
          </View>
        </View>

        <View style={[s.block, { marginTop: space.lg }]}>
          <Button label={ex ? '저장' : '추적 시작'} onPress={save} disabled={!q.trim()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  block: { paddingHorizontal: space.xl, paddingTop: space.xl },
  gap: { marginTop: space.md },
  gapSm: { marginTop: space.sm },
});
