import React from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { useStore } from '@/lib/store';
import { pushErrorHint } from '@/lib/push';
import { DEFAULT_ALERT_PREFS, PRIVACY_URL, TERMS_URL, SITE, type AlertPrefs } from '@/lib/api';
import { radius, space, useTheme, type ThemeMode } from '@/lib/theme';
import { tapLight, tapSelect, tapWarning } from '@/lib/haptics';
import { Button, Divider, ListItem, Segmented, SwitchItem, T } from '@/components/ui';

const CONTACT_URL = SITE + '/contact';
const APP_STORE_REVIEW_URL = 'https://apps.apple.com/kr/app/id6846911840?action=write-review';

const TYPE_ROWS: [keyof AlertPrefs['types'], string, string][] = [
  ['priceDrop', '가격 인하', '추적 중인 매물이나 시세가 내려가면'],
  ['targetReached', '목표가 이하', '정한 목표가 이하로 내려오면'],
  ['statusChange', '예약 · 판매완료', '예약중 · 판매완료 · 글 삭제 · 다시 판매중'],
  ['newLowest', '새 최저가 매물', '전체 시세 추적에 새 매물이나 싼 매물이 뜨면'],
];

const DROP_CHIPS = [
  { id: 'all', label: '모든 변동', won: 0, pct: 0 },
  { id: 'w5000', label: '5,000원↑', won: 5000, pct: 0 },
  { id: 'w10000', label: '1만원↑', won: 10000, pct: 0 },
  { id: 'p5', label: '5%↑', won: 0, pct: 5 },
  { id: 'p10', label: '10%↑', won: 0, pct: 10 },
];

const QH_PRESETS: [string, number, number][] = [
  ['22시 ~ 07시', 22, 7],
  ['23시 ~ 08시', 23, 8],
  ['00시 ~ 09시', 0, 9],
];

const THEME_ITEMS: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: '시스템 자동' },
  { key: 'light', label: '라이트' },
  { key: 'dark', label: '다크' },
];

const fmtHour = (h: number) => String(((h % 24) + 24) % 24).padStart(2, '0') + '시';

export default function SettingsScreen() {
  const {
    settings,
    setAlertPrefs,
    push,
    enablePush,
    resetAll,
    themeMode,
    setThemeMode,
    recentSearches,
    recentListings,
    clearRecentSearches,
    clearRecentListings,
    clearCache,
    showToast,
  } = useStore();
  const { colors } = useTheme();
  const ap = settings.alertPrefs || DEFAULT_ALERT_PREFS;
  const pushText = !push
    ? '확인 중'
    : push.status === 'granted'
      ? '켜짐'
      : push.status === 'denied'
        ? '꺼짐'
        : push.status === 'unsupported'
          ? '지원 안 함'
          : '오류';
  const pushSub =
    push?.status === 'error'
      ? (push.permission === 'granted' ? '알림 권한은 허용됐지만 기기 등록이 안 됐어요 · ' : '') + pushErrorHint(push.message)
      : push?.status === 'denied'
        ? '알림이 꺼져 있어요 눌러서 설정에서 켤 수 있어요'
        : undefined;

  const onPushPress = async () => {
    if (push?.status === 'denied') {
      Linking.openSettings();
      return;
    }
    if (push?.status === 'error') showToast('푸시 알림을 다시 확인하고 있어요');
    const r = await enablePush();
    if (r.status === 'granted') showToast('푸시 알림이 켜졌어요');
    else if (r.status === 'denied') showToast('푸시 알림이 꺼져 있어요');
    else if (r.status === 'error') showToast(pushErrorHint(r.message));
  };

  const reset = () => {
    const doReset = () => {
      tapWarning();
      resetAll();
      showToast('추적 정보를 모두 지웠어요');
    };
    if (Platform.OS === 'web') {
      doReset();
      return;
    }
    Alert.alert('추적 정보를 모두 지울까요?', '추적 중인 매물, 전체 시세 추적, 알림 기록이 지워져요', [
      { text: '취소', style: 'cancel' },
      { text: '지우기', style: 'destructive', onPress: doReset },
    ]);
  };

  const stepHour = (field: 'startHour' | 'endHour', delta: number) => {
    tapSelect();
    const cur = ap.quietHours[field];
    const next = ((cur + delta) % 24 + 24) % 24;
    setAlertPrefs({ quietHours: { ...ap.quietHours, [field]: next } });
  };

  const curDropId = DROP_CHIPS.find((c) => c.won === ap.minDropWon && c.pct === ap.minDropPct)?.id || 'all';
  const version = Constants.expoConfig?.version || '1.0.7';

  return (
    <ScrollView style={[s.screen, { backgroundColor: colors.bg }]} contentContainerStyle={{ paddingBottom: space.xl * 2 }}>
      {/* 화면 테마 */}
      <T v="caption" style={s.label}>화면 테마</T>
      <View style={s.themeWrap}>
        <Segmented<ThemeMode>
          items={THEME_ITEMS}
          value={themeMode}
          onChange={(m) => {
            setThemeMode(m);
            showToast(m === 'dark' ? '다크 모드로 바꿨어요' : m === 'light' ? '라이트 모드로 바꿨어요' : '시스템 설정을 따라가요');
          }}
        />
      </View>

      <Divider />

      {/* 알림 설정 */}
      <T v="caption" style={s.label}>알림 설정</T>
      <ListItem
        icon="notifications-outline"
        title="푸시 알림 권한"
        value={pushText}
        sub={pushSub}
        onPress={onPushPress}
      />
      <SwitchItem
        title="전체 알림 받기"
        sub={ap.muted ? '모든 알림이 일시정지돼 있어요 추적 목록은 유지돼요' : '추적 중인 매물과 시세 변동을 알려 드려요'}
        value={!ap.muted}
        onChange={(v) => {
          setAlertPrefs({ muted: !v });
          showToast(v ? '전체 알림을 켰어요' : '전체 알림을 잠시 껐어요');
        }}
      />
      <SwitchItem
        title="방해금지 시간"
        sub={
          ap.quietHours.enabled
            ? fmtHour(ap.quietHours.startHour) + ' ~ ' + fmtHour(ap.quietHours.endHour) + ' (한국시간 기준)'
            : '설정한 시간에는 푸시 알림을 보내지 않아요'
        }
        value={ap.quietHours.enabled}
        onChange={(v) => setAlertPrefs({ quietHours: { ...ap.quietHours, enabled: v } })}
      />
      {ap.quietHours.enabled ? (
        <View style={[s.qhBox, { backgroundColor: colors.surface }]}>
          <View style={s.qhRow}>
            <View style={s.qhCol}>
              <Text style={[s.qhCap, { color: colors.textMuted }]}>시작 시각</Text>
              <View style={[s.stepper, { backgroundColor: colors.bg, borderColor: colors.line }]}>
                <Pressable onPress={() => stepHour('startHour', -1)} style={[s.stepBtn, { backgroundColor: colors.surface }]}>
                  <Text style={[s.stepBtnTxt, { color: colors.text }]}>-</Text>
                </Pressable>
                <Text style={[s.stepVal, { color: colors.text }]}>{fmtHour(ap.quietHours.startHour)}</Text>
                <Pressable onPress={() => stepHour('startHour', 1)} style={[s.stepBtn, { backgroundColor: colors.surface }]}>
                  <Text style={[s.stepBtnTxt, { color: colors.text }]}>+</Text>
                </Pressable>
              </View>
            </View>
            <Text style={[s.qhTilde, { color: colors.textMuted }]}>~</Text>
            <View style={s.qhCol}>
              <Text style={[s.qhCap, { color: colors.textMuted }]}>종료 시각</Text>
              <View style={[s.stepper, { backgroundColor: colors.bg, borderColor: colors.line }]}>
                <Pressable onPress={() => stepHour('endHour', -1)} style={[s.stepBtn, { backgroundColor: colors.surface }]}>
                  <Text style={[s.stepBtnTxt, { color: colors.text }]}>-</Text>
                </Pressable>
                <Text style={[s.stepVal, { color: colors.text }]}>{fmtHour(ap.quietHours.endHour)}</Text>
                <Pressable onPress={() => stepHour('endHour', 1)} style={[s.stepBtn, { backgroundColor: colors.surface }]}>
                  <Text style={[s.stepBtnTxt, { color: colors.text }]}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>
          <View style={s.chipRow}>
            {QH_PRESETS.map(([lb, sh, eh]) => {
              const on = ap.quietHours.startHour === sh && ap.quietHours.endHour === eh;
              return (
                <Pressable
                  key={lb}
                  onPress={() => {
                    tapSelect();
                    setAlertPrefs({ quietHours: { enabled: true, startHour: sh, endHour: eh } });
                  }}
                  style={[
                    s.chip,
                    { backgroundColor: on ? colors.accent : colors.bg, borderColor: on ? colors.accent : colors.line },
                  ]}
                >
                  <Text style={[s.chipTxt, { color: on ? colors.onAccent : colors.textSub }]}>{lb}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <T v="caption" style={s.subLabel}>알림 종류</T>
      {TYPE_ROWS.map(([k, t, d]) => (
        <SwitchItem
          key={k}
          title={t}
          sub={d}
          value={ap.types[k]}
          onChange={(v) => setAlertPrefs({ types: { ...ap.types, [k]: v } })}
        />
      ))}

      <View style={s.dropBox}>
        <Text style={[s.dropTitle, { color: colors.text }]}>최소 가격 인하 조건</Text>
        <Text style={[s.dropSub, { color: colors.textMuted }]}>너무 작은 변동 알림을 줄일 수 있어요</Text>
        <View style={s.chipRow}>
          {DROP_CHIPS.map((c) => {
            const on = curDropId === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  tapSelect();
                  setAlertPrefs({ minDropWon: c.won, minDropPct: c.pct });
                }}
                style={[
                  s.chip,
                  { backgroundColor: on ? colors.accent : colors.bg, borderColor: on ? colors.accent : colors.line },
                ]}
              >
                <Text style={[s.chipTxt, { color: on ? colors.onAccent : colors.textSub }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Divider />

      {/* 검색 & 데이터 관리 */}
      <T v="caption" style={s.label}>검색 · 데이터 관리</T>
      <ListItem icon="location-outline" title="기본 지역" value={settings.region?.label || '전국'} onPress={() => router.push('/region')} />
      <ListItem
        icon="time-outline"
        title="최근 검색어 비우기"
        value={recentSearches.length + '개'}
        onPress={() => {
          tapLight();
          clearRecentSearches();
          showToast('최근 검색어를 비웠어요');
        }}
      />
      <ListItem
        icon="eye-outline"
        title="최근 본 매물 비우기"
        value={recentListings.length + '개'}
        onPress={() => {
          tapLight();
          clearRecentListings();
          showToast('최근 본 매물을 비웠어요');
        }}
      />
      <ListItem
        icon="sparkles-outline"
        title="임시 캐시 비우기"
        onPress={() => {
          tapLight();
          clearCache();
          showToast('임시 캐시를 비웠어요');
        }}
      />

      <Divider />

      {/* 앱 정보 & 지원 */}
      <T v="caption" style={s.label}>앱 정보 · 지원</T>
      <ListItem icon="information-circle-outline" title="앱 버전" value={'v' + version} />
      <ListItem
        icon="star-outline"
        title="앱스토어 리뷰 남기기"
        onPress={() => Linking.openURL(APP_STORE_REVIEW_URL).catch(() => WebBrowser.openBrowserAsync(APP_STORE_REVIEW_URL))}
      />
      <ListItem
        icon="chatbubble-ellipses-outline"
        title="문의 및 버그 제보"
        onPress={() => WebBrowser.openBrowserAsync(CONTACT_URL)}
      />
      <ListItem icon="document-text-outline" title="이용약관" onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)} />
      <ListItem icon="shield-checkmark-outline" title="개인정보처리방침" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} />
      <ListItem icon="globe-outline" title="중고중고 웹사이트" onPress={() => WebBrowser.openBrowserAsync(SITE)} />

      <T v="caption" style={s.note}>
        매물 정보는 번개장터 · 중고나라 · 당근의 공개 검색 결과예요 · 채팅과 결제는 각 앱에서 직접 해 주세요
      </T>
      <Button label="추적 정보 모두 지우기" kind="text" onPress={reset} />
      <T v="caption" muted style={{ textAlign: 'center' }}>중고중고 v{version}</T>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  label: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xs },
  subLabel: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xs },
  themeWrap: { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.lg },
  note: { paddingHorizontal: space.xl, paddingVertical: space.lg },
  qhBox: {
    marginHorizontal: space.xl,
    marginBottom: space.md,
    padding: space.md,
    borderRadius: radius.card,
    gap: 10,
  },
  qhRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  qhCol: { flex: 1, gap: 4 },
  qhCap: { fontSize: 11.5, fontWeight: '600' },
  qhTilde: { fontSize: 16, fontWeight: '700', marginTop: 16 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
  },
  stepBtn: { width: 32, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  stepBtnTxt: { fontSize: 16, fontWeight: '700' },
  stepVal: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  dropBox: { paddingHorizontal: space.xl, paddingVertical: space.md, gap: 6 },
  dropTitle: { fontSize: 15, fontWeight: '600' },
  dropSub: { fontSize: 12.5, marginBottom: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipTxt: { fontSize: 12.5, fontWeight: '700' },
});
