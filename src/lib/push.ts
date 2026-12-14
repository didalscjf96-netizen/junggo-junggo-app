import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type PushResult =
  | { status: 'granted'; token: string; env: 'production' | 'sandbox' }
  | { status: 'denied' | 'unsupported' | 'error'; token: null; message?: string };

/**
 * 알림 권한을 받고 APNs 기기 토큰(hex)을 가져와요. Expo 계정·Expo 푸시 서비스는 쓰지 않아요.
 * 서버는 이 토큰으로 Apple APNs에 직접 보내요(.p8 키, docs/PUSH_APNS.md).
 * TestFlight·App Store 빌드는 production, Xcode 디버그 빌드는 sandbox APNs를 써요.
 */
export async function registerForPush(): Promise<PushResult> {
  if (Platform.OS === 'web' || !Device.isDevice) return { status: 'unsupported', token: null };
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: '가격 알림', importance: Notifications.AndroidImportance.HIGH });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return { status: 'denied', token: null };
    const t = await Notifications.getDevicePushTokenAsync();
    return { status: 'granted', token: String(t.data), env: __DEV__ ? 'sandbox' : 'production' };
  } catch (e: any) {
    return { status: 'error', token: null, message: String(e?.message || e) };
  }
}

/** 앱이 직접 찾은 변화도 바로 알려요(서버 푸시가 오기 전에 앱을 열었을 때). */
export async function localNotify(title: string, body: string, data: Record<string, unknown>) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body, data }, trigger: null });
  } catch {}
}
