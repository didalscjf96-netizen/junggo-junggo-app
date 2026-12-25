import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { size, space, type, useTheme } from '@/lib/theme';
import { useStore } from '@/lib/store';
import { AlertsTabIcon, HomeTabIcon, SettingsTabIcon, TrackTabIcon } from '@/components/Icons';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { unread } = useStore();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginTop: 1 },
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: size.tabBar + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + space.xs,
        },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: type.h2.fontSize, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
        headerStyle: { backgroundColor: colors.bg },
        sceneStyle: { backgroundColor: colors.bg },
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
          title: '추적',
          headerTitle: '추적',
          tabBarIcon: ({ focused, color: c }) => <TrackTabIcon active={focused} tint={c as string} size={22} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: '알림',
          headerTitle: '알림',
          tabBarBadge: unread ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent, fontSize: 10, fontWeight: '700' },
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
