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
          items={[{ key: 'listing', label: '찜한 매물 ' + listings.length }, { key: 'model', label: '관심 시세 ' + models.length }]}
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
            <Empty title="찜한 매물이 없어요" sub="매물 카드에서 하트를 누르면 가격·예약·판매완료를 알려드려요." />
          ) : listings.map((l) => {
            const x = listingState[l.id];
            const price = x?.price ?? l.price;
            const status = x?.status ?? l.status;
            const dead = status === '판매완료' || status === '삭제됨';
            return (
              <Row
                key={l.id}
                thumb={l.image}
                dim={dead}
                title={l.title}
                price={won(price)}
                priceExtra={<Delta now={price} prev={l.price} won />}
                sub={[status, l.site, ago(l.addedAt) + ' 찜'].join(' · ')}
                onPress={() =>
                  openListingDetail({
                    listing: {
                      site: l.site,
                      title: l.title,
                      price,
                      status,
                      image: l.image,
                      posted: null,
                      posted_rel: ago(l.addedAt) + ' 찜',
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
          <Empty title="추적 중인 관심 물건이 없어요" sub="모델·지역·목표가를 정하면 시세를 기록하고 싸게 뜨면 알려드려요." action="관심 물건 추가" onAction={() => router.push('/track/new')} />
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
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: space.xl + space.lg, marginTop: space.xs },
});
