import React from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { useStore, type Settings } from '@/lib/store';
import { PRIVACY_URL, TERMS_URL, SITE } from '@/lib/api';
import { color, space } from '@/lib/theme';
import { Button, Divider, ListItem, SwitchItem, T } from '@/components/ui';

const ROWS: [keyof Settings['notify'], string, string][] = [
  ['belowTarget', '목표가 이하 매물', '관심 물건이 목표가 이하로 올라오면'],
  ['belowMarket', '시세보다 싼 매물', '새 매물이 시세보다 정한 만큼 싸면'],
  ['newListing', '새 매물', '관심 물건에 새 매물이 올라오면'],
  ['priceChange', '추적 중인 매물 가격 변동', '가격을 내리거나 올리면'],
  ['status', '추적 중인 매물 상태', '예약중 · 판매완료 · 글 삭제'],
];

export default function SettingsScreen() {
  const { settings, setSettings, push, enablePush, resetAll } = useStore();
  const pushText = !push ? '확인 중' : push.status === 'granted' ? '켜짐' : push.status === 'denied' ? '꺼짐' : push.status === 'unsupported' ? '지원 안 함' : '오류';
  const reset = () => {
    if (Platform.OS === 'web') { resetAll(); return; }
    Alert.alert('추적 정보를 모두 지울까요?', '추적 중인 매물, 전체 시세 추적, 알림 기록이 지워져요', [{ text: '취소', style: 'cancel' }, { text: '지우기', style: 'destructive', onPress: () => resetAll() }]);
  };
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: space.xl * 2 }}>
      <T v="caption" style={s.label}>알림</T>
      <ListItem icon="notifications-outline" title="푸시 알림" value={pushText} onPress={() => (push?.status === 'denied' ? Linking.openSettings() : enablePush())} />
      {ROWS.map(([k, t, d]) => <SwitchItem key={k} title={t} sub={d} value={settings.notify[k]} onChange={(v) => setSettings({ notify: { ...settings.notify, [k]: v } })} />)}
      <Divider />
      <T v="caption" style={s.label}>검색</T>
      <ListItem icon="location-outline" title="기본 지역" value={settings.region?.label || '전국'} onPress={() => router.push('/region')} />
      <Divider />
      <T v="caption" style={s.label}>정보</T>
      <ListItem icon="shield-checkmark-outline" title="개인정보처리방침" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} />
      <ListItem icon="document-text-outline" title="이용약관" onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)} />
      <ListItem icon="globe-outline" title="중고중고 웹사이트" onPress={() => WebBrowser.openBrowserAsync(SITE)} />
      <T v="caption" style={s.note}>매물 정보는 번개장터 · 중고나라 · 당근의 공개 검색 결과예요 · 채팅과 결제는 각 앱에서 직접 해 주세요</T>
      <Button label="추적 정보 모두 지우기" kind="text" onPress={reset} />
      <T v="caption" muted style={{ textAlign: 'center' }}>중고중고 {Constants.expoConfig?.version || ''}</T>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  label: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xs },
  note: { paddingHorizontal: space.xl, paddingVertical: space.lg },
});
