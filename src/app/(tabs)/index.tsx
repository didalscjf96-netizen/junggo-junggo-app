import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, space, size } from '@/lib/theme';
import { useStore } from '@/lib/store';
import { Card, Delta, Field, Icon, Logo, Row, SectionHeader, T, Empty } from '@/components/ui';
import { Sparkline } from '@/components/Chart';
import { won } from '@/lib/format';

export default function Home() {
  const insets = useSafeAreaInsets();
  const { models, listings, modelState, listingState, localHistory } = useStore();
  const [q, setQ] = useState('');
  const go = () => { const v = q.trim(); if (v) router.push({ pathname: '/search', params: { q: v } }); };
  const changed = listings.filter((l) => { const x = listingState[l.id]; return x && (x.price !== l.price || x.status !== '판매중'); }).length;

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: space.xl * 2 }} keyboardShouldPersistTaps="handled">
      <View style={s.pad}>
        <Logo />
        <T v="title" style={{ marginTop: space.xl }}>어떤 중고를{'\n'}찾고 있나요?</T>
        <View style={{ marginTop: space.xl }}>
          <Field big icon="search-outline" value={q} onChangeText={setQ} onSubmitEditing={go} placeholder="모델명 검색 (예: 아이폰 15 128GB)" returnKeyType="search" />
        </View>
      </View>

      <SectionHeader title="내 추적" action="전체" onAction={() => router.push('/track')} />
      <View style={[s.pad, s.stats]}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/track', params: { tab: 'listing' } })}>
          <Card>
            <T v="caption">찜한 매물</T>
            <T v="h2" style={{ marginTop: space.xs }}>{listings.length}개</T>
            <T v="caption" muted>{changed ? '변동 ' + changed + '건' : '변동 없음'}</T>
          </Card>
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/track', params: { tab: 'model' } })}>
          <Card>
            <T v="caption">관심 물건</T>
            <T v="h2" style={{ marginTop: space.xs }}>{models.length}개</T>
            <T v="caption" muted>{models.reduce((a, m) => a + (modelState[m.id]?.newUrls.length || 0), 0)}건 새 매물</T>
          </Card>
        </Pressable>
      </View>

      {models.length ? (
        <View style={{ marginTop: space.sm }}>
          {models.slice(0, 3).map((m) => {
            const h = localHistory[m.id] || [];
            const med = modelState[m.id]?.median || h[h.length - 1]?.median || 0;
            return (
              <Row
                key={m.id}
                title={m.q}
                price={med ? won(med) : '확인 전'}
                priceExtra={h.length > 1 ? <Delta now={h[h.length - 1].median} prev={h[0].median} /> : null}
                sub="시세(중앙값)"
                onPress={() => router.push('/model/' + m.id)}
                right={<Sparkline points={h.map((p) => p.median)} />}
              />
            );
          })}
        </View>
      ) : (
        <Empty title="아직 추적 중인 물건이 없어요" sub="검색해서 시세를 추적하거나 매물을 찜해 보세요." action="관심 물건 추가" onAction={() => router.push('/track/new')} />
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  pad: { paddingHorizontal: space.xl },
  stats: { flexDirection: 'row', gap: space.md },
});
