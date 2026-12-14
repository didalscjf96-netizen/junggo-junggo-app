import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { color, size, space, type } from '@/lib/theme';
import { useStore } from '@/lib/store';

export default function TabsLayout() {
  const { unread } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: color.text,
        tabBarInactiveTintColor: color.textMuted,
        tabBarLabelStyle: { fontSize: type.caption.fontSize - 2, fontWeight: '500' },
        tabBarStyle: { backgroundColor: color.bg, borderTopColor: color.line, height: size.tabBar + insets.bottom, paddingTop: space.xs, paddingBottom: insets.bottom + space.xs },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: type.h2.fontSize, fontWeight: '700', color: color.text },
        headerStyle: { backgroundColor: color.bg },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '홈', headerShown: false, tabBarIcon: ({ color: c }) => <Icon name="home-outline" tint={c as string} /> }} />
      <Tabs.Screen name="track" options={{ title: '추적', headerTitle: '추적', tabBarIcon: ({ color: c }) => <Icon name="heart-outline" tint={c as string} /> }} />
      <Tabs.Screen name="alerts" options={{ title: '알림', headerTitle: '알림', tabBarBadge: unread ? (unread > 99 ? '99+' : unread) : undefined, tabBarBadgeStyle: { backgroundColor: color.accent, fontSize: type.caption.fontSize - 3 }, tabBarIcon: ({ color: c }) => <Icon name="notifications-outline" tint={c as string} /> }} />
      <Tabs.Screen name="settings" options={{ title: '설정', headerTitle: '설정', tabBarIcon: ({ color: c }) => <Icon name="settings-outline" tint={c as string} /> }} />
    </Tabs>
  );
}
