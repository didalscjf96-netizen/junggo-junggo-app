import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useStore } from '@/lib/store';
import { color, space } from '@/lib/theme';
import { ago, won } from '@/lib/format';
import { Delta, Empty, IconButton, Row, Segmented, T } from '@/components/ui';
import { Sparkline } from '@/components/Chart';
import { openListingDetail } from '@/lib/listingNav';

type Tab = 'listing' | 'model';

export default function Track() {
  const p = useLocalSearchParams<{ tab?: string }>();
  const { models, listings, modelState, listingState, localHistory, refreshAll, refreshing, lastRefresh } = useStore();
  const [tab, setTab] = useState<Tab>(p.tab === 'model' ? 'model' : 'listing');
  useEffect(() => { if (p.tab === 'model' || p.tab === 'listing') setTab(p.tab); }, [p.tab]);

  useFocusEffect(useCallback(() => {
    if ((models.length || listings.length) && Date.now() - lastRefresh > 10 * 60 * 1000) refreshAll();
  }, [models.length, listings.length, lastRefresh]));

  return (
    <View style={s.screen}>
      <Stack.Screen options={{}} />
      <View style={s.top}>
        <Segmented<Tab>
          items={[{ key: 'listing', label: '이 매물 추적 ' + listings.length }, { key: 'model', label: '전체 시세 추적 ' + models.length }]}
          value={tab}
          onChange={setTab}
        />
        <View style={s.meta}>
          <T v="caption" muted>{refreshing ? '가격 확인 중…' : lastRefresh ? ago(lastRefresh) + ' 확인' : '당겨서 새로고침'}</T>
          {tab === 'model' ? <IconButton name="add-outline" label="관심 물건 추가" onPress={() => router.push('/track/new')} /> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl * 2 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={color.text} />}>
        {tab === 'listing' ? (
          listings.length === 0 ? (
            <Empty title="추적 중인 매물이 없어요" sub="매물 상세에서 '이 매물 추적'을 누르면 그 매물의 가격·예약·판매완료를 알려드려요" />
          ) : listings.map((l) => {
            const x = listingState[l.id];
            const price = x?.price ?? l.price;
            const status = x?.status ?? l.status;
            const dead = status === '판매완료' || status === '삭제됨';
            const tp = l.targetPrice ?? l.target ?? null;
            const diff = price - l.price;
            const pctDiff = l.price ? Math.round((price / l.price - 1) * 1000) / 10 : 0;
            return (
              <Row
                key={l.id}
                thumb={l.image}
                dim={dead}
                title={l.title}
                price={won(price)}
                priceExtra={<Delta now={price} prev={l.price} won />}
                sub={[
                  '추적 중',
                  status,
                  l.site,
                  diff ? '시작가 ' + won(l.price) + ' 대비 ' + (diff < 0 ? '▼' : '▲') + Math.abs(diff).toLocaleString('ko-KR') + '원 (' + (pctDiff > 0 ? '+' : '') + pctDiff + '%)' : '시작가 ' + won(l.price),
                ].join(' · ')}
                right={
                  tp ? (
                    <View style={[s.tpBadge, price > 0 && price <= tp && s.tpBadgeHit]}>
                      <T v="caption" style={price > 0 && price <= tp ? { color: color.deal, fontWeight: '700' } : undefined}>목표 {won(tp)}</T>
                    </View>
                  ) : null
                }
                onPress={() =>
                  openListingDetail({
                    listing: {
                      site: l.site,
                      title: l.title,
                      price,
                      status,
                      image: l.image,
                      posted: null,
                      posted_rel: ago(l.addedAt) + ' 추적 시작',
                      url: l.url,
                    },
                    q: l.q,
                    savedPrice: l.price,
                  })
                }
              />
            );
          })
        ) : models.length === 0 ? (
          <Empty title="전체 시세 추적 중인 물건이 없어요" sub="모델·지역·목표가를 정하면 그 물건 전체의 시세를 기록하고 싸게 뜨면 알려드려요" action="전체 시세 추적 추가" onAction={() => router.push('/track/new')} />
        ) : models.map((m) => {
          const st = modelState[m.id];
          const h = localHistory[m.id] || [];
          const med = st?.median || h[h.length - 1]?.median || 0;
          const newN = st?.newUrls.length || 0;
          return (
            <Row
              key={m.id}
              title={m.q}
              price={med ? won(med) : '확인 전'}
              priceExtra={h.length > 1 ? <Delta now={h[h.length - 1].median} prev={h[0].median} /> : null}
              sub={[st ? '최저 ' + won(st.min) : null, newN ? '새 매물 ' + newN : null, m.target ? '목표 ' + won(m.target) : null].filter(Boolean).join(' · ')}
              onPress={() => router.push('/model/' + m.id)}
              right={<Sparkline points={h.map((p) => p.median)} />}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  top: { paddingHorizontal: space.xl, paddingTop: space.sm },
  tpBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: color.line, backgroundColor: color.bg },
  tpBadgeHit: { borderColor: color.deal, backgroundColor: color.dealSoft },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: space.xl + space.lg, marginTop: space.xs },
});
