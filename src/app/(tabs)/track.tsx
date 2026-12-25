import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useStore } from '@/lib/store';
import { color, radius, space, useTheme } from '@/lib/theme';
import { tapLight, tapWarning } from '@/lib/haptics';
import { ago, won } from '@/lib/format';
import { Delta, Empty, Icon, IconButton, Row, Segmented, T } from '@/components/ui';
import { Sparkline } from '@/components/Chart';
import { openListingDetail } from '@/lib/listingNav';

type Tab = 'listing' | 'model' | 'recent';

export default function Track() {
  const p = useLocalSearchParams<{ tab?: string }>();
  const {
    models,
    listings,
    modelState,
    listingState,
    localHistory,
    refreshAll,
    refreshing,
    lastRefresh,
    settings,
    toggleListingAlertPaused,
    toggleModelAlertPaused,
    removeListing,
    removeModel,
    recentListings,
    clearRecentListings,
    showToast,
  } = useStore();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>(p.tab === 'model' ? 'model' : p.tab === 'recent' ? 'recent' : 'listing');
  useEffect(() => { if (p.tab === 'model' || p.tab === 'listing' || p.tab === 'recent') setTab(p.tab); }, [p.tab]);

  useFocusEffect(useCallback(() => {
    if ((models.length || listings.length) && Date.now() - lastRefresh > 10 * 60 * 1000) refreshAll();
  }, [models.length, listings.length, lastRefresh]));

  const muted = !!settings.alertPrefs?.muted;

  const confirmDelete = (title: string, onConfirm: () => void) => {
    if (Platform.OS === 'web') {
      onConfirm();
      return;
    }
    Alert.alert('추적을 삭제할까요?', title, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: onConfirm },
    ]);
  };

  return (
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{}} />
      <View style={s.top}>
        <Segmented<Tab>
          items={[
            { key: 'listing', label: '이 매물 ' + listings.length },
            { key: 'model', label: '전체 시세 ' + models.length },
            { key: 'recent', label: '최근 본 ' + recentListings.length },
          ]}
          value={tab}
          onChange={setTab}
        />
        <View style={s.meta}>
          <T v="caption" muted>{refreshing ? '가격 확인 중…' : lastRefresh ? ago(lastRefresh) + ' 확인' : '당겨서 새로고침'}</T>
          <View style={s.metaRight}>
            <Pressable
              onPress={() => router.push('/(tabs)/settings')}
              style={({ pressed }) => [s.setLink, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
            >
              <Icon name="notifications-outline" size={14} tint={colors.textSub} />
              <Text style={[s.setLinkText, { color: colors.textSub }]}>{muted ? '전체 알림 꺼짐' : '알림 설정'}</Text>
            </Pressable>
            {tab === 'model' ? <IconButton name="add-outline" label="관심 물건 추가" onPress={() => router.push('/track/new')} /> : null}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: space.xl * 2 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.text} />}>
        {tab === 'listing' ? (
          listings.length === 0 ? (
            <Empty title="추적 중인 매물이 없어요" sub="매물 상세에서 '이 매물 추적'을 누르면 그 매물의 가격·예약·판매완료를 알려드려요" />
          ) : listings.map((l) => {
            const x = listingState[l.id];
            const price = x?.price ?? l.price;
            const status = x?.status ?? l.status;
            const dead = status === '판매완료' || status === '삭제됨';
            const paused = !!l.paused;
            const tp = l.targetPrice ?? l.target ?? null;
            const diff = price - l.price;
            const pctDiff = l.price ? Math.round((price / l.price - 1) * 1000) / 10 : 0;
            return (
              <View key={l.id} style={[s.cardWrap, { borderBottomColor: colors.line }, paused && s.cardPaused]}>
                <Row
                  thumb={l.image}
                  dim={dead || paused}
                  title={l.title}
                  price={won(price)}
                  priceExtra={<Delta now={price} prev={l.price} won />}
                  sub={[
                    paused ? '알림 꺼짐' : '추적 중',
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
                <View style={s.itemActions}>
                  {paused ? (
                    <View style={s.pausePill}>
                      <Text style={s.pausePillText}>알림 꺼짐</Text>
                    </View>
                  ) : null}
                  <View style={{ flex: 1 }} />
                  <Pressable
                    onPress={() => { tapLight(); toggleListingAlertPaused(l.id); showToast(paused ? '이 매물 알림을 켰어요' : '이 매물 알림을 껐어요'); }}
                    style={({ pressed }) => [s.actBtn, { borderColor: colors.line, backgroundColor: colors.bg }, paused && { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
                    accessibilityRole="button"
                  >
                    <Icon name={paused ? 'notifications-outline' : 'notifications-off-outline'} size={14} tint={colors.text} />
                    <Text style={[s.actBtnText, { color: colors.text }]}>{paused ? '알림 켜기' : '알림 끄기'}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => confirmDelete(l.title, () => { tapWarning(); removeListing(l.id); showToast('매물 추적을 삭제했어요'); })}
                    style={({ pressed }) => [s.actBtn, s.actBtnDanger, { backgroundColor: colors.bg }, pressed && { opacity: 0.7 }]}
                    accessibilityRole="button"
                  >
                    <Icon name="trash-outline" size={14} tint={colors.up} />
                    <Text style={[s.actBtnText, { color: color.up }]}>삭제</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : tab === 'recent' ? (
          recentListings.length === 0 ? (
            <Empty title="최근 본 매물이 없어요" sub="매물 상세를 열면 여기에 모여요" />
          ) : (
            <>
              <View style={s.recentHead}>
                <Text style={[s.recentHeadText, { color: colors.textSub }]}>최근 본 매물 {recentListings.length}개</Text>
                <Pressable
                  onPress={() => {
                    tapLight();
                    clearRecentListings();
                    showToast('최근 본 매물을 비웠어요');
                  }}
                  hitSlop={8}
                >
                  <Text style={[s.recentClear, { color: colors.textMuted }]}>비우기</Text>
                </Pressable>
              </View>
              {recentListings.map((item) => (
                <Pressable
                  key={item.url}
                  onPress={() => {
                    tapLight();
                    openListingDetail({ listing: item });
                  }}
                  style={({ pressed }) => [s.recentRow, { borderBottomColor: colors.line }, pressed && { opacity: 0.8 }]}
                >
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={[s.recentThumb, { backgroundColor: colors.surface }]} />
                  ) : (
                    <View style={[s.recentThumb, { backgroundColor: colors.surface }]} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[s.recentTitle, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
                    <Text style={[s.recentPrice, { color: colors.text }]}>{won(item.price)}</Text>
                  </View>
                </Pressable>
              ))}
            </>
          )
        ) : models.length === 0 ? (
          <Empty title="전체 시세 추적 중인 물건이 없어요" sub="모델·지역·목표가를 정하면 그 물건 전체의 시세를 기록하고 싸게 뜨면 알려드려요" action="전체 시세 추적 추가" onAction={() => router.push('/track/new')} />
        ) : models.map((m) => {
          const st = modelState[m.id];
          const h = localHistory[m.id] || [];
          const med = st?.median || h[h.length - 1]?.median || 0;
          const newN = st?.newUrls.length || 0;
          const paused = !!m.paused;
          return (
            <View key={m.id} style={[s.cardWrap, { borderBottomColor: colors.line }, paused && s.cardPaused]}>
              <Row
                dim={paused}
                title={m.q}
                price={med ? won(med) : '확인 전'}
                priceExtra={h.length > 1 ? <Delta now={h[h.length - 1].median} prev={h[0].median} /> : null}
                sub={[paused ? '알림 꺼짐' : null, st ? '최저 ' + won(st.min) : null, newN ? '새 매물 ' + newN : null, m.target ? '목표 ' + won(m.target) : null].filter(Boolean).join(' · ')}
                onPress={() => router.push('/model/' + m.id)}
                right={<Sparkline points={h.map((p) => p.median)} />}
              />
              <View style={s.itemActions}>
                {paused ? (
                  <View style={s.pausePill}>
                    <Text style={s.pausePillText}>알림 꺼짐</Text>
                  </View>
                ) : null}
                <View style={{ flex: 1 }} />
                <Pressable
                  onPress={() => { tapLight(); toggleModelAlertPaused(m.id); showToast(paused ? '시세 알림을 켰어요' : '시세 알림을 껐어요'); }}
                  style={({ pressed }) => [s.actBtn, { borderColor: colors.line, backgroundColor: colors.bg }, paused && { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
                  accessibilityRole="button"
                >
                  <Icon name={paused ? 'notifications-outline' : 'notifications-off-outline'} size={14} tint={colors.text} />
                  <Text style={[s.actBtnText, { color: colors.text }]}>{paused ? '알림 켜기' : '알림 끄기'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => confirmDelete(m.q + ' 시세 추적을 삭제할까요?', () => removeModel(m.id))}
                  style={({ pressed }) => [s.actBtn, s.actBtnDanger, { backgroundColor: colors.bg }, pressed && { opacity: 0.7 }]}
                  accessibilityRole="button"
                >
                  <Icon name="trash-outline" size={14} tint={colors.up} />
                  <Text style={[s.actBtnText, { color: color.up }]}>삭제</Text>
                </Pressable>
              </View>
            </View>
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
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  setLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1, borderColor: color.line },
  setLinkText: { fontSize: 11.5, fontWeight: '700', color: color.textSub },
  cardWrap: { borderBottomWidth: 1, borderBottomColor: color.line },
  cardPaused: { backgroundColor: '#FAFAFA' },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    marginTop: -4,
  },
  pausePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: '#FFF4E0' },
  pausePillText: { fontSize: 11, fontWeight: '700', color: '#A2600B' },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  actBtnMuted: { backgroundColor: color.surface },
  actBtnDanger: { borderColor: '#F2C6CA' },
  actBtnText: { fontSize: 12, fontWeight: '700', color: color.text },
  recentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
  recentHeadText: { fontSize: 12.5, fontWeight: '600' },
  recentClear: { fontSize: 12.5, fontWeight: '500' },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.xl, paddingVertical: 12, borderBottomWidth: 1 },
  recentThumb: { width: 56, height: 56, borderRadius: 10 },
  recentTitle: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  recentPrice: { fontSize: 14, fontWeight: '800', marginTop: 3 },
});
