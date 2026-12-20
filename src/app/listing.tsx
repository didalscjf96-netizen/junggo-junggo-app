import React from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import { getSelectedListing } from '@/lib/listingNav';
import { condOf } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, platformStyle, radius, space } from '@/lib/theme';
import { man, won } from '@/lib/format';
import { Empty, T } from '@/components/ui';
import { EmptyPhotoIcon } from '@/components/Icons';

export default function ListingDetail() {
  const insets = useSafeAreaInsets();
  const payload = getSelectedListing();
  const { isWatched, toggleListing } = useStore();

  if (!payload) {
    return (
      <View style={s.screen}>
        <Stack.Screen options={{ title: '상품 상세' }} />
        <Empty title="매물 정보를 찾을 수 없어요" action="돌아가기" onAction={() => router.back()} />
      </View>
    );
  }

  const { listing, q, stats, savedPrice } = payload;
  const pf = platformStyle(listing.site);
  const cond = condOf(listing.title);
  const saved = isWatched(listing.url);

  // 시세 비교 계산
  const hasStats = !!stats && stats.median > 0;
  const median = stats?.median || 0;
  const min = stats?.min || 0;
  const max = stats?.max || 0;
  const diff = hasStats ? listing.price - median : 0;
  const diffPct = hasStats && median > 0 ? Math.round((diff / median) * 100) : 0;

  let verdictText = '현재 시세와 비슷해요';
  let verdictColor: string = color.text;
  let verdictBg: string = color.surface;
  if (hasStats) {
    if (diffPct <= -5 && Math.abs(diff) >= 3000) {
      verdictText = `시세보다 ${won(Math.abs(diff))} 저렴해요 (${diffPct}%)`;
      verdictColor = color.deal;
      verdictBg = color.dealSoft;
    } else if (diffPct >= 5 && Math.abs(diff) >= 3000) {
      verdictText = `시세보다 ${won(Math.abs(diff))} 높아요 (+${diffPct}%)`;
      verdictColor = color.up;
      verdictBg = '#FEF2F2';
    }
  }

  // 범위 바 위치 계산 (0% ~ 100%)
  const span = Math.max(1, max - min);
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const pricePos = hasStats ? (max === min ? 50 : clamp(((listing.price - min) / span) * 100)) : 50;
  const medianPos = hasStats ? (max === min ? 50 : clamp(((median - min) / span) * 100)) : 50;

  const openOriginal = () => {
    Linking.openURL(listing.url).catch(() => {
      WebBrowser.openBrowserAsync(listing.url, {
        controlsColor: color.accent,
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      }).catch(() => {});
    });
  };

  const trackQuery = q || listing.title.split(/\s+/).slice(0, 3).join(' ');

  return (
    <View style={s.screen}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              onPress={() => toggleListing(listing, q)}
              hitSlop={10}
              accessibilityLabel={saved ? '찜 해제' : '찜하기'}
              style={s.headerBtn}
            >
              <Ionicons name={saved ? 'heart' : 'heart-outline'} size={22} color={saved ? color.heart : color.text} />
            </Pressable>
          ),
        }}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 110 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* 대형 정사각 상품 이미지 */}
        <View style={s.heroWrap}>
          {listing.image ? (
            <Image source={{ uri: listing.image }} style={s.heroImg} resizeMode="cover" />
          ) : (
            <View style={s.heroEmpty}>
              <EmptyPhotoIcon size={52} tint="#CBD5E1" />
              <T v="caption" muted style={{ marginTop: space.sm }}>등록된 이미지가 없어요</T>
            </View>
          )}
        </View>

        {/* 기본 정보 */}
        <View style={s.section}>
          <View style={s.badgeRow}>
            <View style={[s.pfPill, { backgroundColor: pf.soft }]}>
              <View style={[s.pfDot, { backgroundColor: pf.solid }]} />
              <Text style={[s.pfPillText, { color: pf.text }]}>{pf.label}</Text>
            </View>
            <View style={s.condPill}>
              <Text style={s.condText}>{cond}</Text>
            </View>
            {listing.status && listing.status !== '판매중' ? (
              <View style={s.statusPill}>
                <Text style={s.statusText}>{listing.status}</Text>
              </View>
            ) : null}
          </View>

          <Text style={s.title}>{listing.title}</Text>

          <View style={s.priceRow}>
            <Text style={s.price}>{won(listing.price)}</Text>
            {savedPrice && savedPrice !== listing.price ? (
              <Text style={[s.savedDelta, { color: listing.price < savedPrice ? color.down : color.up }]}>
                찜 당시 {won(savedPrice)}
              </Text>
            ) : null}
          </View>

          <View style={s.metaRow}>
            {listing.region ? (
              <View style={s.metaChip}>
                <Ionicons name="location-outline" size={13} color={color.textSub} />
                <Text style={s.metaText}>{listing.region}</Text>
              </View>
            ) : null}
            {listing.posted_rel ? (
              <View style={s.metaChip}>
                <Ionicons name="time-outline" size={13} color={color.textSub} />
                <Text style={s.metaText}>{listing.posted_rel}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.divider} />

        {/* 시세 비교 분석 카드 */}
        <View style={s.section}>
          <View style={s.cardHead}>
            <Text style={s.sectionTitle}>시세 비교 분석</Text>
            {hasStats ? <Text style={s.sampleCount}>매물 {stats.count}건 기준</Text> : null}
          </View>

          {hasStats ? (
            <View style={s.analysisCard}>
              <View style={[s.verdictBanner, { backgroundColor: verdictBg }]}>
                <Text style={[s.verdictText, { color: verdictColor }]}>{verdictText}</Text>
              </View>

              {/* 최저가 — 중앙값 — 최고가 가로 범위 바 */}
              <View style={s.barWrap}>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: `${pricePos}%` }]} />
                  <View style={[s.medianTick, { left: `${medianPos}%` }]} />
                  <View style={[s.priceMarker, { left: `${pricePos}%` }]} />
                </View>

                <View style={s.barLabels}>
                  <View>
                    <Text style={s.barLabelCap}>최저가</Text>
                    <Text style={s.barLabelVal}>{man(min)}</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={s.barLabelCap}>시세(중앙값)</Text>
                    <Text style={[s.barLabelVal, { color: color.text }]}>{man(median)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={s.barLabelCap}>최고가</Text>
                    <Text style={s.barLabelVal}>{man(max)}</Text>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push({ pathname: '/search', params: { q: trackQuery } })}
              style={({ pressed }) => [s.lookupCard, pressed && { backgroundColor: color.surfacePressed }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.lookupTitle}>이 상품의 현재 시세가 궁금한가요?</Text>
                <Text style={s.lookupSub}>'{trackQuery}' 시세 바로 비교하기</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={color.text} />
            </Pressable>
          )}

          {/* 플랫폼 안내 캡션 */}
          <View style={s.infoBox}>
            <Ionicons name="information-circle-outline" size={16} color={color.textSub} />
            <Text style={s.infoText}>판매자 상세 글과 채팅은 원본 플랫폼에서 확인할 수 있어요.</Text>
          </View>
        </View>
      </ScrollView>

      {/* 하단 고정 액션 바 */}
      <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          onPress={() => toggleListing(listing, q)}
          style={({ pressed }) => [s.subActionBtn, pressed && { backgroundColor: color.surface }]}
          accessibilityLabel={saved ? '찜 해제' : '찜하기'}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={21} color={saved ? color.heart : color.text} />
          <Text style={s.subActionLabel}>{saved ? '찜됨' : '찜'}</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push({ pathname: '/track/new', params: { q: trackQuery } })}
          style={({ pressed }) => [s.subActionBtn, pressed && { backgroundColor: color.surface }]}
          accessibilityLabel="가격 추적"
        >
          <Ionicons name="notifications-outline" size={20} color={color.text} />
          <Text style={s.subActionLabel}>가격 추적</Text>
        </Pressable>

        <Pressable
          onPress={openOriginal}
          style={({ pressed }) => [s.ctaBtn, pressed && { opacity: 0.86 }]}
          accessibilityRole="button"
        >
          <View style={[s.ctaDot, { backgroundColor: pf.solid }]} />
          <Text style={s.ctaText}>{pf.label}에서 거래하기</Text>
          <Ionicons name="open-outline" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  headerBtn: { padding: 4 },
  heroWrap: { width: '100%', aspectRatio: 1, backgroundColor: color.surface },
  heroImg: { width: '100%', height: '100%' },
  heroEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  section: { paddingHorizontal: space.xl, paddingVertical: space.lg },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  pfPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  pfDot: { width: 7, height: 7, borderRadius: 3.5 },
  pfPillText: { fontSize: 12, fontWeight: '700' },
  condPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  condText: { fontSize: 11.5, fontWeight: '600', color: color.textSub },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: '#FEF2F2' },
  statusText: { fontSize: 11.5, fontWeight: '700', color: color.up },
  title: { fontSize: 18, lineHeight: 25, fontWeight: '600', color: color.text, letterSpacing: -0.35, marginTop: 12 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 10 },
  price: { fontSize: 27, lineHeight: 33, fontWeight: '800', color: color.text, letterSpacing: -0.7 },
  savedDelta: { fontSize: 13, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: color.textSub },
  divider: { height: 8, backgroundColor: color.surface },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: color.text, letterSpacing: -0.3 },
  sampleCount: { fontSize: 12, color: color.textMuted },
  analysisCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
    padding: space.lg,
  },
  verdictBanner: { borderRadius: radius.sm + 2, paddingHorizontal: 12, paddingVertical: 10 },
  verdictText: { fontSize: 14, fontWeight: '700', letterSpacing: -0.2 },
  barWrap: { marginTop: 22 },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: '#ECEEF1', position: 'relative', justifyContent: 'center' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: '#D1D5DB' },
  medianTick: {
    position: 'absolute',
    top: -4,
    width: 2,
    height: 16,
    marginLeft: -1,
    backgroundColor: color.textSub,
    borderRadius: 1,
  },
  priceMarker: {
    position: 'absolute',
    top: -6,
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
    backgroundColor: color.text,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  barLabelCap: { fontSize: 11, color: color.textMuted },
  barLabelVal: { fontSize: 13.5, fontWeight: '700', color: color.textSub, marginTop: 2 },
  lookupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.lg,
    borderRadius: radius.card,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  lookupTitle: { fontSize: 14, fontWeight: '700', color: color.text },
  lookupSub: { fontSize: 12.5, color: color.textSub, marginTop: 2 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  infoText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: color.textSub },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: space.lg,
    paddingTop: 10,
    backgroundColor: color.bg,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  subActionBtn: {
    minWidth: 54,
    height: 50,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  subActionLabel: { fontSize: 10.5, fontWeight: '600', color: color.text },
  ctaBtn: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaDot: { width: 8, height: 8, borderRadius: 4 },
  ctaText: { fontSize: 15.5, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
});
