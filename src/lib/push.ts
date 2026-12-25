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
  | { status: 'granted'; token: string; env: 'production' | 'sandbox'; permission: 'granted' }
  | { status: 'denied' | 'unsupported'; token: null; message?: string; permission?: 'denied' | 'unknown' }
  | { status: 'error'; token: null; message?: string; permission: 'granted' | 'unknown' };

let inflight: Promise<PushResult> | null = null;

function reasonOf(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message?: unknown }).message === 'string') {
    return (e as { message: string }).message;
  }
  return String(e || '알 수 없는 오류');
}

/** 설정 화면에 보여 줄 짧은 한국어 이유. 원문 오류는 뒤에 짧게 붙여요 */
export function pushErrorHint(message?: string): string {
  const raw = (message || '').replace(/\s+/g, ' ').trim();
  const lower = raw.toLowerCase();
  let hint = '알림 등록에 실패했어요 눌러서 다시 시도해 주세요';
  if (lower.includes('aps-environment') || lower.includes('entitlement')) {
    hint = '앱에 푸시 권한이 빠져 있어요 눌러서 다시 시도해 주세요';
  } else if (lower.includes('newer async call')) {
    hint = '이전 확인이 겹쳤어요 눌러서 다시 시도해 주세요';
  } else if (lower.includes('network') || lower.includes('offline') || lower.includes('internet')) {
    hint = '네트워크 때문에 알림 등록이 안 됐어요 눌러서 다시 시도해 주세요';
  }
  if (!raw) return hint;
  const short = raw.length > 80 ? raw.slice(0, 80) : raw;
  return hint + ' · ' + short;
}

async function registerForPushOnce(): Promise<PushResult> {
  if (Platform.OS === 'web' || !Device.isDevice) return { status: 'unsupported', token: null };
  let permission: 'granted' | 'denied' | 'unknown' = 'unknown';
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: '가격 알림', importance: Notifications.AndroidImportance.HIGH });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return { status: 'denied', token: null, permission: 'denied' };
    permission = 'granted';
    const t = await Notifications.getDevicePushTokenAsync();
    const token = String(t.data || '').trim();
    if (!token) {
      return { status: 'error', token: null, permission: 'granted', message: '기기 토큰이 비어 있어요' };
    }
    return { status: 'granted', token, env: __DEV__ ? 'sandbox' : 'production', permission: 'granted' };
  } catch (e: unknown) {
    return { status: 'error', token: null, permission: permission === 'granted' ? 'granted' : 'unknown', message: reasonOf(e) };
  }
}

/**
 * 알림 권한을 받고 APNs 기기 토큰(hex)을 가져와요. Expo 계정·Expo 푸시 서비스는 쓰지 않아요.
 * 서버는 이 토큰으로 Apple APNs에 직접 보내요(.p8 키, docs/PUSH_APNS.md).
 * TestFlight·App Store 빌드는 production, Xcode 디버그 빌드는 sandbox APNs를 써요.
 * 동시에 두 번 부르면 네이티브 쪽 이전 요청이 취소되므로 진행 중인 요청을 같이 기다려요.
 */
export function registerForPush(): Promise<PushResult> {
  if (inflight) return inflight;
  inflight = registerForPushOnce().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** 앱이 직접 찾은 변화도 바로 알려요(서버 푸시가 오기 전에 앱을 열었을 때). */
export async function localNotify(title: string, body: string, data: Record<string, unknown>) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body, data }, trigger: null });
  } catch {}
}
