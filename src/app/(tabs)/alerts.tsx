import React, { useCallback, useRef, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { eventBody, eventTitle, useStore } from '@/lib/store';
import type { WatchEvent } from '@/lib/api';
import { radius, size, space, useTheme, weight } from '@/lib/theme';
import { ago } from '@/lib/format';
import { tapLight, tapWarning } from '@/lib/haptics';
import { Empty, Icon, T } from '@/components/ui';
import { openListing } from '@/components/ListingRow';

const ICON: Record<WatchEvent['kind'], React.ComponentProps<typeof Ionicons>['name']> = {
  new_listing: 'sparkles-outline',
  listing_below_target: 'flag-outline',
  below_target: 'flag-outline',
  below_market: 'trending-down-outline',
  price_drop: 'arrow-down-outline',
  price_up: 'arrow-up-outline',
  reserved: 'time-outline',
  sold: 'checkmark-circle-outline',
  deleted: 'trash-outline',
  relisted: 'refresh-outline',
};

export default function Alerts() {
  const {
    events,
    lastSeenEventAt,
    markEventsSeen,
    deleteAlert,
    clearAllAlerts,
    settings,
    setAlertPrefs,
    refreshAll,
    refreshing,
    showToast,
  } = useStore();
  const { colors, isDark } = useTheme();
  const listRef = useRef<FlatList<WatchEvent>>(null);
  const [showTop, setShowTop] = useState(false);

  useFocusEffect(
    useCallback(() => {
      markEventsSeen();
    }, [events.length]),
  );

  const muted = !!settings.alertPrefs?.muted;

  const confirmClearAll = () => {
    if (!events.length) return;
    const doClear = () => {
      tapWarning();
      clearAllAlerts();
      showToast('모든 알림을 삭제했어요');
    };
    if (Platform.OS === 'web') {
      doClear();
      return;
    }
    Alert.alert('알림을 모두 삭제할까요?', '최근 알림 ' + events.length + '건이 모두 지워져요', [
      { text: '취소', style: 'cancel' },
      { text: '모두 삭제', style: 'destructive', onPress: doClear },
    ]);
  };

  return (
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <View style={[s.topBar, { borderBottomColor: colors.line }]}>
        <Pressable
          onPress={() => {
            tapLight();
            setAlertPrefs({ muted: !muted });
            showToast(muted ? '전체 알림을 켰어요' : '전체 알림을 껐어요');
          }}
          style={({ pressed }) => [
            s.topBtn,
            { borderColor: colors.line, backgroundColor: colors.bg },
            pressed && { backgroundColor: colors.surface },
          ]}
          accessibilityRole="button"
        >
          <Text style={[s.topBtnText, { color: colors.text }]}>{muted ? '알림 켜기' : '알림 끄기'}</Text>
        </Pressable>
        <Pressable
          onPress={confirmClearAll}
          disabled={!events.length}
          style={({ pressed }) => [
            s.topBtn,
            { borderColor: colors.line, backgroundColor: colors.bg },
            !events.length && s.topBtnDim,
            pressed && { backgroundColor: colors.surface },
          ]}
          accessibilityRole="button"
        >
          <Text style={[s.topBtnText, { color: colors.text }]}>전체 삭제</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => {
            tapLight();
            router.push('/(tabs)/settings');
          }}
          style={({ pressed }) => [
            s.gearBtn,
            { borderColor: colors.line, backgroundColor: colors.bg },
            pressed && { backgroundColor: colors.surface },
          ]}
          accessibilityLabel="알림 설정"
        >
          <Icon name="settings-outline" size={16} tint={colors.text} />
          <Text style={[s.topBtnText, { color: colors.text }]}>알림 설정</Text>
        </Pressable>
      </View>

      {muted ? (
        <View
          style={[
            s.muteBanner,
            {
              backgroundColor: isDark ? '#2A2210' : '#FFFBEB',
              borderColor: isDark ? '#4A3A15' : '#F3E3A6',
            },
          ]}
        >
          <Icon name="notifications-off-outline" size={16} tint={isDark ? '#FBBF24' : '#8A530B'} />
          <Text style={[s.muteText, { color: isDark ? '#FDE68A' : '#8A530B' }]}>
            전체 알림이 꺼져 있어요 추적 목록은 유지돼요
          </Text>
          <Pressable
            onPress={() => {
              tapLight();
              setAlertPrefs({ muted: false });
              showToast('전체 알림을 다시 켰어요');
            }}
            style={[s.muteBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={[s.muteBtnText, { color: colors.onAccent }]}>다시 켜기</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        style={s.list}
        data={events}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingBottom: space.xl * 2, flexGrow: 1 }}
        onScroll={(e) => setShowTop(e.nativeEvent.contentOffset.y > 400)}
        scrollEventThrottle={100}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.text} />}
        ListEmptyComponent={
          <Empty
            title="아직 알림이 없어요"
            sub="관심 물건을 추적해 두면 가격이 내려갈 때 여기와 푸시로 알려 드려요"
          />
        }
        renderItem={({ item: e }) => {
          const fresh = e.at > lastSeenEventAt;
          const tint =
            e.kind === 'price_drop' || e.kind === 'below_target' || e.kind === 'below_market' || e.kind === 'listing_below_target'
              ? colors.down
              : e.kind === 'price_up'
                ? colors.up
                : colors.text;
          return (
            <View style={[s.rowWrap, fresh && { backgroundColor: colors.accentSoft }]}>
              <Pressable
                onPress={() => {
                  tapLight();
                  if (e.watchId.startsWith('m_')) router.push('/model/' + e.watchId);
                  else if (e.url) openListing(e.url);
                }}
                style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.surface }]}
              >
                <View style={[s.icon, { backgroundColor: colors.surface }]}>
                  <Icon name={ICON[e.kind]} size={size.iconSm} tint={tint} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <T v="body2" style={{ fontWeight: weight.semibold }} numberOfLines={1}>
                    {eventTitle(e)}
                  </T>
                  <T v="caption" numberOfLines={2}>
                    {eventBody(e)}
                  </T>
                  <T v="caption" muted>
                    {ago(e.at)}
                  </T>
                </View>
              </Pressable>
              <Pressable
                onPress={() => {
                  tapLight();
                  deleteAlert(e.id);
                  showToast('알림을 삭제했어요');
                }}
                hitSlop={8}
                accessibilityLabel="알림 삭제"
                style={({ pressed }) => [s.delBtn, pressed && { opacity: 0.5 }]}
              >
                <Icon name="close-outline" size={18} tint={colors.textMuted} />
              </Pressable>
            </View>
          );
        }}
      />

      {showTop ? (
        <Pressable
          onPress={() => {
            tapLight();
            listRef.current?.scrollToOffset({ offset: 0, animated: true });
          }}
          accessibilityLabel="맨 위로"
          style={[s.topFab, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="arrow-up" size={20} color={colors.onAccent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  list: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
  },
  topBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  topBtnDim: { opacity: 0.4 },
  topBtnText: { fontSize: 12, fontWeight: '700' },
  gearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  muteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: space.xl,
    marginTop: space.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  muteText: { flex: 1, fontSize: 13, fontWeight: '600' },
  muteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  muteBtnText: { fontSize: 12, fontWeight: '700' },
  rowWrap: { flexDirection: 'row', alignItems: 'center', paddingRight: space.md },
  row: { flex: 1, flexDirection: 'row', gap: space.md, paddingLeft: space.xl, paddingRight: space.sm, paddingVertical: space.md },
  icon: { width: size.avatar, height: size.avatar, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  delBtn: { padding: 8, alignItems: 'center', justifyContent: 'center' },
  topFab: {
    position: 'absolute',
    right: space.lg,
    bottom: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});
