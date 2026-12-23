import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import * as api from '@/lib/api';
import { getSelectedListing } from '@/lib/listingNav';
import { condOf } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, platformStyle, radius, space } from '@/lib/theme';
import { man, won } from '@/lib/format';
import { Empty, T } from '@/components/ui';
import { EmptyPhotoIcon } from '@/components/Icons';

export default function ListingDetail() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const payload = getSelectedListing();
  const { isWatched, toggleListing } = useStore();

  const [detail, setDetail] = useState<api.ItemDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  const listingUrl = payload?.listing.url || '';
  const listingSite = payload?.listing.site || '';

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setPhotoIdx(0);
    setBrokenPhotos({});
    if (!listingUrl || !listingSite) {
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    api
      .fetchItemDetail(listingUrl, listingSite)
      .then((d) => {
        if (!alive) return;
        setDetail(d);
      })
      .finally(() => {
        if (alive) setDetailLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [listingUrl, listingSite]);

  const photos = useMemo(() => {
    const raw =
      detail?.images && detail.images.length > 0
        ? detail.images
        : payload?.listing.image
          ? [payload.listing.image]
          : [];
    return raw.filter((u) => !!u && !brokenPhotos[u]);
  }, [detail, payload?.listing.image, brokenPhotos]);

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
  const isDaangn = listing.site === '당근';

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

  const onGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (screenWidth <= 0) return;
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
    const bounded = Math.max(0, Math.min(Math.max(0, photos.length - 1), idx));
    if (bounded !== photoIdx) setPhotoIdx(bounded);
  };

  const detailChips: [string, string][] = [];
  if (detail?.condition) detailChips.push(['상태', detail.condition]);
  if (detail?.tradeMethod) detailChips.push(['거래', detail.tradeMethod]);
  if (detail?.shippingFee) detailChips.push(['배송', detail.shippingFee]);
  if (detail?.location) detailChips.push(['지역', detail.location]);
  if (detail?.sellerName) detailChips.push(['판매자', detail.sellerName]);
  if (typeof detail?.views === 'number' && detail.views > 0) {
    detailChips.push(['조회', detail.views.toLocaleString('ko-KR')]);
  }
  if (typeof detail?.likes === 'number' && detail.likes > 0) {
    detailChips.push(['찜', detail.likes.toLocaleString('ko-KR')]);
  }

  const displayIdx = Math.min(photoIdx, Math.max(0, photos.length - 1));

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
        {/* 다중 사진 스와이프 갤러리 (원본 비율 유지 · 크롭 없음) */}
        <View style={[s.heroWrap, { height: screenWidth }]}>
          {photos.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={onGalleryScroll}
                onMomentumScrollEnd={onGalleryScroll}
                scrollEventThrottle={16}
              >
                {photos.map((uri) => (
                  <View key={uri} style={[s.slide, { width: screenWidth, height: screenWidth }]}>
                    <Image
                      source={{ uri }}
                      style={s.heroImg}
                      resizeMode="contain"
                      onError={() => setBrokenPhotos((prev) => ({ ...prev, [uri]: true }))}
                    />
                  </View>
                ))}
              </ScrollView>
              {photos.length > 1 ? (
                <View style={s.counterBadge}>
                  <Text style={s.counterText}>
                    {displayIdx + 1} / {photos.length}
                  </Text>
                </View>
              ) : null}
            </>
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
              <Text style={s.condText}>{detail?.condition || cond}</Text>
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
            {listing.region || detail?.location ? (
              <View style={s.metaChip}>
                <Ionicons name="location-outline" size={13} color={color.textSub} />
                <Text style={s.metaText}>{listing.region || detail?.location}</Text>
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

        {/* 판매자 설명 & 상세 정보 */}
        <View style={s.section}>
          <View style={s.cardHead}>
            <Text style={s.sectionTitle}>판매자 설명</Text>
            {detailLoading ? <Text style={s.sampleCount}>불러오는 중</Text> : null}
          </View>

          {detailChips.length > 0 ? (
            <View style={s.detailChipRow}>
              {detailChips.map(([k, v]) => (
                <View key={k} style={s.detailChip}>
                  <Text style={s.detailChipKey}>{k}</Text>
                  <Text style={s.detailChipVal}>{v}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {detailLoading ? (
            <View style={s.skelWrap}>
              <View style={[s.skelLine, { width: '92%' }]} />
              <View style={[s.skelLine, { width: '78%' }]} />
              <View style={[s.skelLine, { width: '56%' }]} />
            </View>
          ) : detail?.description ? (
            <View style={s.descBox}>
              <Text style={s.descText}>{detail.description}</Text>
            </View>
          ) : (
            <View style={s.descBox}>
              <Text style={s.descEmpty}>원본 매물에 별도 설명이 없거나 불러오지 못했어요</Text>
            </View>
          )}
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
            <Text style={s.infoText}>
              {isDaangn
                ? '당근 매물은 당근 앱에서 검색해 채팅과 거래를 진행해 주세요'
                : '채팅과 결제는 원본 플랫폼에서 직접 진행해 주세요'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* 하단 고정 액션 바 */}
      <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {isDaangn ? (
          <>
            <Pressable
              onPress={() => toggleListing(listing, q)}
              style={({ pressed }) => [s.wideSubBtn, pressed && { backgroundColor: color.surface }]}
              accessibilityLabel={saved ? '찜 해제' : '찜하기'}
            >
              <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? color.heart : color.text} />
              <Text style={s.wideSubText}>{saved ? '찜 완료' : '찜하기'}</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push({ pathname: '/track/new', params: { q: trackQuery } })}
              style={({ pressed }) => [s.ctaBtn, pressed && { opacity: 0.86 }]}
              accessibilityRole="button"
            >
              <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
              <Text style={s.ctaText}>가격 추적 알림</Text>
            </Pressable>
          </>
        ) : (
          <>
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
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  headerBtn: { padding: 4 },
  heroWrap: { width: '100%', backgroundColor: color.surface, position: 'relative' },
  slide: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  heroImg: { width: '100%', height: '100%' },
  heroEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  counterBadge: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(20, 20, 24, 0.78)',
  },
  counterText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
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
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12.5, color: color.textSub },
  divider: { height: 8, backgroundColor: color.surface },
  cardHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: color.text, letterSpacing: -0.3 },
  sampleCount: { fontSize: 12, color: color.textSub },
  detailChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 12 },
  detailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
  detailChipKey: { fontSize: 11.5, color: color.textMuted, fontWeight: '600' },
  detailChipVal: { fontSize: 12, color: color.text, fontWeight: '700' },
  skelWrap: { gap: 9, paddingVertical: 6 },
  skelLine: { height: 13, borderRadius: 6, backgroundColor: color.surface },
  descBox: {
    padding: space.lg,
    borderRadius: radius.card,
    backgroundColor: color.surface,
  },
  descText: { fontSize: 14.5, lineHeight: 22, color: color.text, letterSpacing: -0.2 },
  descEmpty: { fontSize: 13, lineHeight: 19, color: color.textMuted },
  analysisCard: {
    padding: space.lg,
    borderRadius: radius.card,
    backgroundColor: color.bg,
    borderWidth: 1,
    borderColor: color.line,
  },
  verdictBanner: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center' },
  verdictText: { fontSize: 14, fontWeight: '700', letterSpacing: -0.2 },
  barWrap: { marginTop: 22 },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: color.surface, position: 'relative', justifyContent: 'center' },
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
    backgroundColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  subActionLabel: { fontSize: 10.5, fontWeight: '600', color: color.textSub },
  wideSubBtn: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.lineStrong,
    backgroundColor: color.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  wideSubText: { fontSize: 14.5, fontWeight: '700', color: color.text },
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
  ctaText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.2 },
});
