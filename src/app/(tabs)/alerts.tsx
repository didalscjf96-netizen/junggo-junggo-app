import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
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
  const { events, lastSeenEventAt, markEventsSeen } = useStore();
  useFocusEffect(useCallback(() => () => markEventsSeen(), []));
  return (
    <FlatList
      style={s.screen}
      data={events}
      keyExtractor={(e) => e.id}
      ListEmptyComponent={<Empty title="아직 알림이 없어요" sub="새 매물이 뜨거나 추적 중인 매물이 바뀌면 여기에 쌓여요" />}
      renderItem={({ item: e }) => {
        const unread = e.at > lastSeenEventAt;
        return (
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
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  row: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.md },
  icon: { width: size.avatar, height: size.avatar, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
});
