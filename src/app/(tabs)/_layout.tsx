import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertsTabIcon, HomeTabIcon, SettingsTabIcon, TrackTabIcon } from '@/components/Icons';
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
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginTop: 1 },
        tabBarStyle: {
          backgroundColor: color.bg,
          borderTopColor: color.line,
          borderTopWidth: 1,
          height: size.tabBar + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + space.xs,
        },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: type.h2.fontSize, fontWeight: '800', color: color.text, letterSpacing: -0.5 },
        headerStyle: { backgroundColor: color.bg },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          headerShown: false,
          tabBarIcon: ({ focused, color: c }) => <HomeTabIcon active={focused} tint={c as string} size={22} />,
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: '찜·추적',
          headerTitle: '찜 · 추적',
          tabBarIcon: ({ focused, color: c }) => <TrackTabIcon active={focused} tint={c as string} size={22} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: '알림',
          headerTitle: '알림',
          tabBarBadge: unread ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: color.text, color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
          tabBarIcon: ({ focused, color: c }) => <AlertsTabIcon active={focused} tint={c as string} size={22} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: '마이',
          headerTitle: '마이',
          tabBarIcon: ({ focused, color: c }) => <SettingsTabIcon active={focused} tint={c as string} size={22} />,
        }}
      />
    </Tabs>
  );
}
