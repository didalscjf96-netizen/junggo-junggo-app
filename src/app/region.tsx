import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as api from '@/lib/api';
import { useStore } from '@/lib/store';
import { deliverRegion } from '@/lib/pick';
import { color, space } from '@/lib/theme';
import { Field, Option, T } from '@/components/ui';

const LV = ['시·도', '시·군·구', '동'];

export default function Region() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { settings, setSettings } = useStore();
  const [all, setAll] = useState<api.RegionOption[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { api.regions().then(setAll).catch((e) => setErr(e.message)); }, []);
  const list = useMemo(() => {
    if (!all) return [];
    const k = q.replace(/\s+/g, '');
    if (!k) return all.filter((x) => x.lv < 2).slice(0, 80);
    return all.filter((x) => x.full.replace(/\s+/g, '').includes(k) || x.label.replace(/\s+/g, '').includes(k)).slice(0, 80);
  }, [all, q]);
  const current = mode === 'pick' ? undefined : settings.region?.id || '';
  const choose = (r: { id: string; label: string } | null) => {
    if (mode === 'pick') deliverRegion(r);
    else setSettings({ region: r });
    router.back();
  };
  return (
    <View style={s.screen}>
      <View style={s.pad}><Field icon="search-outline" value={q} onChangeText={setQ} placeholder="동 · 구 이름 (예: 역삼동)" autoFocus /></View>
      <Option label="전국" sub="지역 설정 안 함" selected={current === ''} onPress={() => choose(null)} />
      {err ? <T v="caption" style={s.pad}>지역 목록을 못 불러왔어요: {err}</T> : !all ? <ActivityIndicator color={color.accent} style={{ marginTop: space.xl }} /> : (
        <FlatList
          data={list}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(x) => x.v}
          renderItem={({ item }) => <Option label={item.label} sub={LV[item.lv]} selected={current === item.v} onPress={() => choose({ id: item.v, label: item.label })} />}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  pad: { paddingHorizontal: space.xl, paddingVertical: space.md },
});
