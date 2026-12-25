import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { StoreProvider } from '@/lib/store';
import { type, useTheme } from '@/lib/theme';
import { openListing } from '@/components/ListingRow';
import { ToastHost } from '@/components/Toast';
import { SplashIntro } from '@/components/SplashIntro';

function useNotificationTaps() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const go = (data: any) => {
      if (!data) return;
      if (typeof data.watchId === 'string' && data.watchId.startsWith('m_')) router.push('/model/' + data.watchId);
      else if (typeof data.url === 'string' && data.url) openListing(data.url);
      else router.push('/track');
    };
    const sub = Notifications.addNotificationResponseReceivedListener((r) => go(r.notification.request.content.data));
    const last = Notifications.getLastNotificationResponse();
    if (last) go(last.notification.request.content.data);
    return () => sub.remove();
  }, []);
}

function RootStack() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerTitleStyle: { fontSize: type.body1.fontSize, fontWeight: '700', color: colors.text },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '중고중고' }} />
        <Stack.Screen name="search" options={{ title: '' }} />
        <Stack.Screen name="listing" options={{ title: '' }} />
        <Stack.Screen name="model/[id]" options={{ title: '' }} />
        <Stack.Screen name="track/new" options={{ presentation: 'modal', title: '관심 물건 추적' }} />
        <Stack.Screen name="region" options={{ presentation: 'modal', title: '지역 설정' }} />
      </Stack>
      <ToastHost />
      <SplashIntro />
    </>
  );
}

export default function RootLayout() {
  useNotificationTaps();
  return (
    <StoreProvider>
      <RootStack />
    </StoreProvider>
  );
}
