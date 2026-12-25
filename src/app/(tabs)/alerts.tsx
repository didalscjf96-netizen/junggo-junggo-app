import React, { useCallback } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useStore, eventBody, EVENT_TEXT } from '@/lib/store';
import type { WatchEvent } from '@/lib/api';
import { color, radius, size, space } from '@/lib/theme';
import { ago } from '@/lib/format';
import { Empty, Icon, T } from '@/components/ui';
import { openListingDetail } from '@/lib/listingNav';

const ICON: Record<WatchEvent['kind'], React.ComponentProps<typeof Icon>['name']> = {
  new_listing: 'sparkles-outline',
  listing_below_target: 'flag-outline',
  below_target: 'flag-outline',
  below_market: 'trending-down-outline',
  price_drop: 'trending-down-outline',
  price_up: 'trending-up-outline',
  reserved: 'time-outline',
  sold: 'checkmark-done-outline',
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
  } = useStore();
  useFocusEffect(useCallback(() => () => markEventsSeen(), []));

  const muted = !!settings.alertPrefs?.muted;

  const onClearAll = () => {
    if (!events.length) return;
    if (Platform.OS === 'web') {
      clearAllAlerts();
      return;
    }
    Alert.alert('알림을 모두 삭제할까요?', '받은 알림 내역이 전부 지워져요', [
      { text: '취소', style: 'cancel' },
      { text: '전체 삭제', style: 'destructive', onPress: () => clearAllAlerts() },
    ]);
  };

  return (
    <View style={s.screen}>
      <View style={s.topBar}>
        <Pressable
          onPress={() => markEventsSeen()}
          disabled={!events.length}
          style={({ pressed }) => [s.topBtn, !events.length && s.topBtnDim, pressed && s.topBtnPressed]}
          accessibilityRole="button"
        >
          <Text style={s.topBtnText}>모두 읽음</Text>
        </Pressable>
        <Pressable
          onPress={onClearAll}
          disabled={!events.length}
          style={({ pressed }) => [s.topBtn, !events.length && s.topBtnDim, pressed && s.topBtnPressed]}
          accessibilityRole="button"
        >
          <Text style={[s.topBtnText, events.length > 0 && { color: color.up }]}>전체 삭제</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => router.push('/(tabs)/settings')}
          style={({ pressed }) => [s.gearBtn, pressed && s.topBtnPressed]}
          accessibilityRole="button"
          accessibilityLabel="알림 설정"
        >
          <Icon name="settings-outline" size={16} tint={color.text} />
          <Text style={s.topBtnText}>알림 설정</Text>
        </Pressable>
      </View>

      {muted ? (
        <View style={s.muteBanner}>
          <Icon name="notifications-off-outline" size={18} tint="#A2600B" />
          <Text style={s.muteText}>전체 알림이 꺼져 있어요</Text>
          <Pressable
            onPress={() => setAlertPrefs({ muted: false })}
            style={({ pressed }) => [s.muteBtn, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
          >
            <Text style={s.muteBtnText}>다시 켜기</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        style={s.list}
        data={events}
        keyExtractor={(e) => e.id}
        ListEmptyComponent={<Empty title="아직 알림이 없어요" sub="새 매물이 뜨거나 추적 중인 매물이 바뀌면 여기에 쌓여요" />}
        renderItem={({ item: e }) => {
          const unread = e.at > lastSeenEventAt;
          return (
            <View style={s.rowWrap}>
              <Pressable
                onPress={() =>
                  e.url
                    ? openListingDetail({
                        listing: {
                          site: e.site || '마켓',
                          title: e.title,
                          price: e.price || 0,
                          status: '판매중',
                          image: null,
                          posted: e.at,
                          posted_rel: ago(e.at),
                          url: e.url,
                        },
                      })
                    : e.watchId.startsWith('m_')
                      ? router.push('/model/' + e.watchId)
                      : null
                }
                style={({ pressed }) => [s.row, pressed && { backgroundColor: color.surface }]}
              >
                <View style={[s.icon, unread && { backgroundColor: color.text }]}>
                  <Icon name={ICON[e.kind]} size={size.iconSm} tint={unread ? '#FFFFFF' : color.textSub} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="caption">{e.kind === 'listing_below_target' ? '이 매물 추적 · 목표가 이하' : EVENT_TEXT[e.kind]} · {ago(e.at)}</T>
                  <T v="body2" numberOfLines={1} style={{ marginTop: space.xs / 2 }}>{e.title}</T>
                  <T v="caption" numberOfLines={1}>{eventBody(e).replace(e.title + ' · ', '')}</T>
                </View>
              </Pressable>
              <Pressable
                onPress={() => deleteAlert(e.id)}
                hitSlop={10}
                style={({ pressed }) => [s.delBtn, pressed && { opacity: 0.5 }]}
                accessibilityRole="button"
                accessibilityLabel="알림 삭제"
              >
                <Icon name="close-outline" size={18} tint={color.textMuted} />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  list: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  topBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  topBtnDim: { opacity: 0.4 },
  topBtnPressed: { backgroundColor: color.surface },
  topBtnText: { fontSize: 12, fontWeight: '700', color: color.text },
  gearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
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
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F3E3A6',
  },
  muteText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#8A530B' },
  muteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.text,
  },
  muteBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  rowWrap: { flexDirection: 'row', alignItems: 'center', paddingRight: space.md },
  row: { flex: 1, flexDirection: 'row', gap: space.md, paddingLeft: space.xl, paddingRight: space.sm, paddingVertical: space.md },
  icon: { width: size.avatar, height: size.avatar, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  delBtn: { padding: 8, alignItems: 'center', justifyContent: 'center' },
});
