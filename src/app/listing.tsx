import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Share,
  TextInput,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import * as Clipboard from 'expo-clipboard';
import * as api from '@/lib/api';
import { getSelectedListing } from '@/lib/listingNav';
import { condOf, isReliableDeal } from '@/lib/market';
import { useStore } from '@/lib/store';
import { color, radius, space, useTheme } from '@/lib/theme';
import { tapLight, tapSuccess } from '@/lib/haptics';
import { man, won } from '@/lib/format';
import { Empty, T } from '@/components/ui';
import type { ListingWatch } from '@/lib/api';
import { EmptyPhotoIcon } from '@/components/Icons';

export default function ListingDetail() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const payload = getSelectedListing();
  const { isWatched, toggleListing, listings, listingState, setListingTargetPrice, toggleListingAlertPaused, addRecentListing, showToast } = useStore();
  const { colors, isDark, platformStyle } = useTheme();
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const [detail, setDetail] = useState<api.ItemDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  const listingUrl = payload?.listing.url || '';
  const listingSite = payload?.listing.site || '';

  useEffect(() => {
    if (payload?.listing?.url) addRecentListing(payload.listing);
  }, [listingUrl]);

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
      <View style={[s.screen, { backgroundColor: colors.bg }]}>
        <Stack.Screen options={{ title: '상품 상세' }} />
        <Empty title="매물 정보를 찾을 수 없어요" action="돌아가기" onAction={() => router.back()} />
      </View>
    );
  }

  const { listing, q, stats, savedPrice } = payload;
  const pf = platformStyle(listing.site);
  const cond = condOf(listing.title);
  const saved = isWatched(listing.url);
  const watch: ListingWatch | undefined = listings.find((l) => l.url === listing.url);
  const wState = watch ? listingState[watch.id] : undefined;
  const targetPrice = watch ? watch.targetPrice ?? watch.target ?? null : null;
  const openTargetSheet = () => {
    setTargetInput(targetPrice ? String(targetPrice) : '');
    setTargetOpen(true);
  };
  const applyTarget = (v: number | null) => {
    if (!watch) return;
    const clean = v && v > 0 ? Math.round(v) : null;
    setListingTargetPrice(watch.id, clean);
    setTargetOpen(false);
    tapSuccess();
    showToast(clean ? '목표가를 ' + won(clean) + '으로 저장했어요' : '목표가를 해제했어요');
  };
  const toggleTrack = () => {
    const next = !saved;
    if (next) tapSuccess();
    else tapLight();
    toggleListing(listing, q);
    showToast(next ? '이 매물 추적을 시작했어요' : '매물 추적을 해제했어요');
  };
  const handleCopyLink = async () => {
    try {
      await Clipboard.setStringAsync(listing.url);
      tapSuccess();
      showToast('링크를 복사했어요');
    } catch {
      showToast('링크 복사에 실패했어요');
    }
  };
  const handleShare = async () => {
    tapLight();
    try {
      await Share.share({
        message: listing.title + ' · ' + won(listing.price) + '\n' + listing.url,
        url: listing.url,
      });
    } catch {}
  };

  // 시세 비교 계산
  const hasStats = !!stats && stats.median > 0;
  const median = stats?.median || 0;
  const min = stats?.min || 0;
  const max = stats?.max || 0;
  const diff = hasStats ? listing.price - median : 0;
  const diffPct = hasStats && median > 0 ? Math.round((diff / median) * 100) : 0;

  let verdictText = '시세 적정 범위예요';
  let verdictColor: string = colors.text;
  let verdictBg: string = colors.surface;
  let priceBadgeText = '';
  if (hasStats) {
    if (median >= 80_000 && listing.price < median * 0.35) {
      verdictText = '시세 대비 크게 낮은 가격이에요 (구성·상태를 확인해 보세요)';
      priceBadgeText = '시세 대비 크게 낮은 가격이에요';
      verdictColor = colors.textSub;
      verdictBg = colors.surface;
    } else if (isReliableDeal(listing.price, median) && diffPct <= -3 && Math.abs(diff) >= 3000) {
      verdictText = `평균 시세(${man(median)}원)보다 ${Math.abs(diffPct)}% 싸요`;
      priceBadgeText = verdictText;
      verdictColor = colors.deal;
      verdictBg = colors.dealSoft;
    } else if (diffPct >= 5 && Math.abs(diff) >= 3000) {
      verdictText = `평균 시세보다 ${diffPct}% 높아요`;
      priceBadgeText = verdictText;
      verdictColor = colors.textSub;
      verdictBg = colors.surface;
    } else {
      priceBadgeText = '시세 적정 범위예요';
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
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Pressable onPress={handleCopyLink} hitSlop={8} accessibilityLabel="링크 복사" style={s.headerBtn}>
                <Ionicons name="link-outline" size={21} color={colors.text} />
              </Pressable>
              <Pressable onPress={handleShare} hitSlop={8} accessibilityLabel="매물 공유" style={s.headerBtn}>
                <Ionicons name="share-outline" size={21} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={toggleTrack}
                hitSlop={8}
                accessibilityLabel={saved ? '이 매물 추적 해제' : '이 매물 추적'}
                style={s.headerBtn}
              >
                <Ionicons name={saved ? 'notifications' : 'notifications-outline'} size={21} color={colors.text} />
              </Pressable>
            </View>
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
        <View style={[s.section, { backgroundColor: colors.bg }]}>
          <View style={s.badgeRow}>
            <View style={[s.pfPill, { backgroundColor: pf.soft }]}>
              <View style={[s.pfDot, { backgroundColor: pf.solid }]} />
              <Text style={[s.pfPillText, { color: pf.text }]}>{pf.label}</Text>
            </View>
            <View style={[s.condPill, { backgroundColor: colors.surface }]}>
              <Text style={[s.condText, { color: colors.textSub }]}>{detail?.condition || cond}</Text>
            </View>
            {listing.status && listing.status !== '판매중' ? (
              <View style={s.statusPill}>
                <Text style={s.statusText}>{listing.status}</Text>
              </View>
            ) : null}
          </View>

          <Text style={[s.title, { color: colors.text }]}>{listing.title}</Text>

          <View style={s.priceRow}>
            <Text style={[s.price, { color: colors.text }]}>{won(listing.price)}</Text>
            {savedPrice && savedPrice !== listing.price ? (
              <Text style={[s.savedDelta, { color: listing.price < savedPrice ? colors.down : colors.up }]}>
                추적 시작가 {won(savedPrice)}
              </Text>
            ) : null}
          </View>
          {priceBadgeText ? (
            <View style={[s.priceCmpPill, { backgroundColor: verdictBg }]}>
              <Text style={[s.priceCmpText, { color: verdictColor }]}>{priceBadgeText}</Text>
            </View>
          ) : null}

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

        {/* 이 매물 추적 카드 */}
        <View style={s.trackWrap}>
          {!watch ? (
            <View style={s.trackCta}>
              <View style={s.trackCtaIcon}>
                <Ionicons name="notifications-outline" size={20} color={color.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.trackCtaTitle}>이 매물만 추적하기</Text>
                <Text style={s.trackCtaSub}>가격 인하 · 예약 · 판매완료 알림</Text>
              </View>
              <Pressable onPress={toggleTrack} style={({ pressed }) => [s.trackCtaBtn, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                <Text style={s.trackCtaBtnText}>추적 시작</Text>
              </Pressable>
            </View>
          ) : (
            <ListingTrackCard
              watch={watch}
              state={wState}
              targetPrice={targetPrice}
              onEditTarget={openTargetSheet}
              onTogglePause={() => { tapLight(); toggleListingAlertPaused(watch.id); showToast(watch.paused ? '이 매물 알림을 켰어요' : '이 매물 알림을 껐어요'); }}
              onStop={toggleTrack}
            />
          )}
        </View>

        <View style={[s.divider, { backgroundColor: colors.surface }]} />

        {/* 판매자 설명 & 상세 정보 */}
        <View style={[s.section, { backgroundColor: colors.bg }]}>
          <View style={s.cardHead}>
            <Text style={[s.sectionTitle, { color: colors.text }]}>판매자 설명</Text>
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
              <Text style={[s.descText, { color: colors.text }]}>{detail.description}</Text>
            </View>
          ) : (
            <View style={s.descBox}>
              <Text style={s.descEmpty}>원본 매물에 별도 설명이 없거나 불러오지 못했어요</Text>
            </View>
          )}
        </View>

        <View style={[s.divider, { backgroundColor: colors.surface }]} />

        {/* 시세 비교 분석 카드 */}
        <View style={[s.section, { backgroundColor: colors.bg }]}>
          <View style={s.cardHead}>
            <Text style={[s.sectionTitle, { color: colors.text }]}>시세 비교 분석</Text>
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
              채팅과 결제는 원본 플랫폼에서 직접 진행해 주세요
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* 하단 고정 액션 바 */}
      <View style={[s.bottomBar, { backgroundColor: colors.bg, borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          onPress={toggleTrack}
          style={({ pressed }) => [s.subActionBtn, saved && s.subActionBtnOn, pressed && { opacity: 0.85 }]}
          accessibilityLabel={saved ? '이 매물 추적 해제' : '이 매물 추적'}
          accessibilityState={{ selected: saved }}
        >
          <Ionicons name={saved ? 'notifications' : 'notifications-outline'} size={20} color={saved ? '#FFFFFF' : color.text} />
          <Text style={[s.subActionLabel, saved && s.subActionLabelOn]}>{saved ? '추적중' : '이 매물 추적'}</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push({ pathname: '/track/new', params: { q: trackQuery } })}
          style={({ pressed }) => [s.subActionBtn, pressed && { backgroundColor: color.surface }]}
          accessibilityLabel="전체 시세 추적"
        >
          <Ionicons name="stats-chart-outline" size={19} color={color.text} />
          <Text style={s.subActionLabel}>전체 시세</Text>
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

      {/* 목표가 설정 시트 */}
      <Modal visible={targetOpen} transparent animationType="slide" onRequestClose={() => setTargetOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetWrap}>
          <Pressable style={s.sheetOverlay} onPress={() => setTargetOpen(false)} />
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <View style={s.sheetGrabber} />
            <Text style={[s.sheetTitle, { color: colors.text }]}>목표가 설정</Text>
            <Text style={s.sheetSub}>이 가격 이하로 내리면 알림</Text>
            <View style={s.quickRow}>
              {[5, 10, 15].map((pctOff) => {
                const base = wState?.price || listing.price;
                const v = Math.round((base * (1 - pctOff / 100)) / 1000) * 1000;
                const on = +targetInput === v;
                return (
                  <Pressable key={pctOff} onPress={() => setTargetInput(String(v))} style={[s.quickChip, on && s.quickChipOn]}>
                    <Text style={[s.quickChipText, on && s.quickChipTextOn]}>-{pctOff}%</Text>
                    <Text style={[s.quickChipPrice, on && s.quickChipTextOn]}>{won(v)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={s.inputRow}>
              <TextInput
                value={targetInput ? Number(targetInput.replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') : ''}
                onChangeText={(t) => setTargetInput(t.replace(/[^0-9]/g, ''))}
                placeholder="원하는 가격"
                placeholderTextColor={color.textMuted}
                keyboardType="number-pad"
                style={[s.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.line }]}
              />
              <Text style={s.inputUnit}>원</Text>
            </View>
            <View style={s.sheetBtns}>
              {targetPrice ? (
                <Pressable onPress={() => applyTarget(null)} style={({ pressed }) => [s.sheetBtnGhost, pressed && { opacity: 0.8 }]}>
                  <Text style={s.sheetBtnGhostText}>목표가 해제</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => applyTarget(+targetInput.replace(/[^0-9]/g, '') || null)}
                disabled={!(+targetInput > 0)}
                style={({ pressed }) => [s.sheetBtn, !(+targetInput > 0) && { opacity: 0.4 }, pressed && { opacity: 0.85 }]}
              >
                <Text style={s.sheetBtnText}>{targetPrice ? '목표가 변경' : '목표가 저장'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const ST_KO: Record<string, string> = { selling: '판매중', reserved: '예약중', sold: '판매완료', deleted: '삭제됨' };
const stKo = (x?: string) => (x ? ST_KO[x] || x : '판매중');
const dtLabel = (t: number) => {
  const d = new Date(t);
  const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
  return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + hh + ':' + mm;
};

function ListingTrackCard({
  watch,
  state,
  targetPrice,
  onEditTarget,
  onTogglePause,
  onStop,
}: {
  watch: ListingWatch;
  state?: { at: number; price: number; status: string; history: { t: number; price: number; status: string }[] };
  targetPrice: number | null;
  onEditTarget: () => void;
  onTogglePause: () => void;
  onStop: () => void;
}) {
  const init = watch.price;
  const cur = state?.price ?? init;
  const status = stKo(state?.status ?? watch.status);
  const diff = cur - init;
  const pctDiff = init ? Math.round((cur / init - 1) * 1000) / 10 : 0;
  const hist = (state?.history && state.history.length ? state.history : [{ t: watch.addedAt, price: init, status: watch.status }]).slice(-8);
  const rows = hist.map((h, k) => ({ ...h, prev: k > 0 ? hist[k - 1] : null })).reverse();
  const reached = !!targetPrice && cur > 0 && cur <= targetPrice;
  const { colors, isDark } = useTheme();
  const dead = status === '판매완료' || status === '삭제됨';
  return (
    <View style={[s.trackCard, { backgroundColor: isDark ? '#18181D' : '#FFFFFF', borderColor: colors.line }]}>
      <View style={s.trackHead}>
        <View style={[s.trackBadge, watch.paused && { backgroundColor: '#FFF4E0' }]}>
          <Ionicons name={watch.paused ? 'notifications-off-outline' : 'notifications'} size={13} color={watch.paused ? '#A2600B' : '#FFFFFF'} />
          <Text style={[s.trackBadgeText, watch.paused && { color: '#A2600B' }]}>{watch.paused ? '알림 꺼짐' : '추적 중'}</Text>
        </View>
        <View style={[s.trackStatus, dead && { backgroundColor: '#FEF2F2' }]}>
          <Text style={[s.trackStatusText, dead && { color: color.up }]}>{status}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable onPress={onTogglePause} hitSlop={8} style={s.trackStop}>
          <Text style={s.trackStopText}>{watch.paused ? '알림 켜기' : '알림 끄기'}</Text>
        </Pressable>
        <Pressable onPress={onStop} hitSlop={8} style={s.trackStop}>
          <Text style={[s.trackStopText, { color: color.up }]}>추적 삭제</Text>
        </Pressable>
      </View>

      <View style={s.trackNums}>
        <View style={s.trackNum}>
          <Text style={s.trackNumCap}>추적 시작가</Text>
          <Text style={s.trackNumVal}>{won(init)}</Text>
        </View>
        <Ionicons name="arrow-forward" size={14} color={color.textMuted} style={{ marginTop: 14 }} />
        <View style={s.trackNum}>
          <Text style={s.trackNumCap}>현재가</Text>
          <Text style={s.trackNumVal}>{status === '삭제됨' ? '-' : won(cur)}</Text>
        </View>
        <View style={[s.trackNum, { alignItems: 'flex-end' }]}>
          <Text style={s.trackNumCap}>변동</Text>
          <Text style={[s.trackNumVal, diff < 0 && { color: color.down }, diff > 0 && { color: color.up }]}>
            {diff ? (diff < 0 ? '▼ ' : '▲ ') + Math.abs(diff).toLocaleString('ko-KR') + '원 (' + (pctDiff > 0 ? '+' : '') + pctDiff + '%)' : '변동 없음'}
          </Text>
        </View>
      </View>

      <Pressable onPress={onEditTarget} style={({ pressed }) => [s.targetRow, pressed && { backgroundColor: color.surfacePressed }]} accessibilityRole="button">
        <Ionicons name="flag-outline" size={18} color={color.text} />
        <View style={{ flex: 1 }}>
          <Text style={s.targetTitle}>목표가 {targetPrice ? won(targetPrice) : '설정'}</Text>
          <Text style={s.targetSub}>
            {targetPrice ? (reached ? '지금 목표가 이하예요' : '이 가격 이하로 내리면 알림') : '이 가격 이하로 내리면 알림 · -5% · -10% 빠른 설정'}
          </Text>
        </View>
        {reached ? (
          <View style={s.reachedPill}>
            <Text style={s.reachedText}>도달</Text>
          </View>
        ) : null}
        <Text style={s.targetEdit}>{targetPrice ? '변경' : '설정'}</Text>
        <Ionicons name="chevron-forward" size={16} color={color.textSub} />
      </Pressable>

      <View style={s.histWrap}>
        <View style={s.histHead}>
          <Text style={s.histTitle}>가격 변동 히스토리</Text>
          <Text style={s.histCount}>
            {hist.length}개 기록{state?.at ? ' · ' + dtLabel(state.at) + ' 확인' : ''}
          </Text>
        </View>
        {rows.map((h, k) => {
          const p = h.prev;
          const dp = p ? h.price - p.price : 0;
          const stChanged = !!p && stKo(p.status) !== stKo(h.status);
          let note = !p ? '추적 시작' : dp ? (dp < 0 ? '▼ ' : '▲ ') + Math.abs(dp).toLocaleString('ko-KR') + '원' : '';
          if (stChanged && p) note += (dp ? ' · ' : '') + stKo(p.status) + ' → ' + stKo(h.status);
          else if (!dp && p && stKo(h.status) !== '판매중') note = stKo(h.status);
          return (
            <View key={h.t + '-' + k} style={s.histRow}>
              <View style={s.histRail}>
                <View style={[s.histDot, k === 0 && s.histDotNow]} />
                {k < rows.length - 1 ? <View style={s.histLine} /> : null}
              </View>
              <Text style={s.histAt}>{dtLabel(h.t)}</Text>
              <Text style={s.histPrice}>{won(h.price)}</Text>
              <Text style={[s.histDelta, dp < 0 && { color: color.down }, dp > 0 && { color: color.up }]} numberOfLines={1}>{note}</Text>
            </View>
          );
        })}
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
  priceCmpPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, marginTop: 8 },
  priceCmpText: { fontSize: 12.5, fontWeight: '700', letterSpacing: -0.2 },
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
  subActionBtnOn: { backgroundColor: color.text, borderColor: color.text },
  subActionLabelOn: { color: '#FFFFFF', fontWeight: '700' },
  trackWrap: { paddingHorizontal: space.xl, paddingBottom: space.lg },
  trackCta: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.card, borderWidth: 1, borderStyle: 'dashed', borderColor: '#D1D5DB', backgroundColor: '#FAFAFA' },
  trackCtaIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  trackCtaTitle: { fontSize: 14.5, fontWeight: '800', color: color.text, letterSpacing: -0.2 },
  trackCtaSub: { fontSize: 12, color: color.textSub, marginTop: 2 },
  trackCtaBtn: { paddingHorizontal: 14, height: 36, borderRadius: radius.pill, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center' },
  trackCtaBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  trackCard: { borderWidth: 1.5, borderColor: color.text, borderRadius: radius.card, padding: 14, backgroundColor: color.bg },
  trackHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  trackBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.text, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  trackBadgeText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  trackHeadTitle: { fontSize: 14, fontWeight: '800', color: color.text },
  trackStatus: { backgroundColor: color.dealSoft, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  trackStatusText: { fontSize: 11, fontWeight: '700', color: color.deal },
  trackStop: { marginLeft: 'auto' },
  trackStopText: { fontSize: 12, color: color.textSub, textDecorationLine: 'underline' },
  trackNums: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'flex-start' },
  trackNum: { flex: 1 },
  trackNumCap: { fontSize: 11, color: color.textMuted },
  trackNumVal: { fontSize: 15, fontWeight: '800', color: color.text, marginTop: 3, letterSpacing: -0.3 },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingHorizontal: 12, paddingVertical: 11, borderRadius: radius.md, backgroundColor: color.surface },
  targetTitle: { fontSize: 13.5, fontWeight: '700', color: color.text },
  targetSub: { fontSize: 11.5, color: color.textSub, marginTop: 2 },
  targetEdit: { fontSize: 12.5, fontWeight: '700', color: color.text },
  reachedPill: { backgroundColor: color.dealSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  reachedText: { fontSize: 11, fontWeight: '800', color: color.deal },
  histWrap: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: color.line },
  histHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  histTitle: { fontSize: 13, fontWeight: '800', color: color.text },
  histCount: { fontSize: 11, color: color.textMuted },
  histRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, minHeight: 28 },
  histRail: { width: 10, alignItems: 'center', alignSelf: 'stretch' },
  histDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D1D5DB', marginTop: 5 },
  histDotNow: { backgroundColor: color.text },
  histLine: { flex: 1, width: 2, backgroundColor: color.line, marginTop: 2 },
  histAt: { width: 78, fontSize: 12, color: color.textSub, marginTop: 1 },
  histPrice: { fontSize: 12.5, fontWeight: '700', color: color.text, minWidth: 76 },
  histDelta: { flex: 1, fontSize: 12, color: color.textSub, marginTop: 1 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheetOverlay: { ...StyleSheet.absoluteFill, backgroundColor: color.overlay },
  sheet: { backgroundColor: color.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: space.xl, paddingTop: 10 },
  sheetGrabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: color.line, marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: color.text },
  sheetSub: { fontSize: 13, color: color.textSub, marginTop: 4 },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  quickChip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: color.line },
  quickChipOn: { backgroundColor: color.text, borderColor: color.text },
  quickChipText: { fontSize: 14, fontWeight: '800', color: color.text },
  quickChipPrice: { fontSize: 11.5, color: color.textSub, marginTop: 2 },
  quickChipTextOn: { color: '#FFFFFF' },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: color.lineStrong, borderRadius: radius.md, paddingHorizontal: 14, height: 50 },
  input: { flex: 1, fontSize: 17, fontWeight: '700', color: color.text, height: '100%' },
  inputUnit: { fontSize: 15, color: color.textSub },
  sheetBtns: { flexDirection: 'row', gap: 8, marginTop: 16 },
  sheetBtn: { flex: 1, height: 50, borderRadius: radius.md, backgroundColor: color.text, alignItems: 'center', justifyContent: 'center' },
  sheetBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  sheetBtnGhost: { height: 50, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  sheetBtnGhostText: { color: color.text, fontSize: 14, fontWeight: '700' },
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
