/**
 * 중고중고 디자인 시스템 — 모든 화면은 이 파일의 토큰만 써요.
 * 색: 흰 배경 + 인디고 하나 + 회색. 파랑(하락)/빨강(상승)은 숫자에만.
 * 글자: 28 / 20 / 17 / 15 / 13, 간격: 4 / 8 / 12 / 16 / 24
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const color = {
  bg: '#FFFFFF',
  surface: '#F5F6F8',
  surfacePressed: '#ECEEF1',
  text: '#191F28',
  textSub: '#6B7684',
  textMuted: '#A0A8B2',
  line: '#EEF0F3',
  accent: '#5B5BD6',
  accentSoft: '#EFEFFC',
  onAccent: '#FFFFFF',
  down: '#3182F6',
  up: '#F04452',
  overlay: 'rgba(25,31,40,0.42)',
  transparent: 'transparent',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 8, md: 12, card: 16, sheet: 24, pill: 999 } as const;

export const size = {
  thumb: 64,
  thumbSm: 48,
  control: 52,
  controlSm: 36,
  icon: 22,
  iconSm: 18,
  avatar: 36,
  hairline: 1,
  sparkW: 72,
  sparkH: 32,
  chartH: 180,
  tabBar: 64,
} as const;

const base: TextStyle = { color: color.text, letterSpacing: -0.3 };
export const type = {
  title: { ...base, fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.8 },
  h2: { ...base, fontSize: 20, lineHeight: 28, fontWeight: '700', letterSpacing: -0.5 },
  body1: { ...base, fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body2: { ...base, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  caption: { ...base, fontSize: 13, lineHeight: 18, fontWeight: '400', color: color.textSub, letterSpacing: -0.1 },
} satisfies Record<string, TextStyle>;
export type TypeName = keyof typeof type;

export const weight = { regular: '400', medium: '500', bold: '700' } as const;

export const card: ViewStyle = { backgroundColor: color.surface, borderRadius: radius.card, padding: space.lg };

export const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as object;
