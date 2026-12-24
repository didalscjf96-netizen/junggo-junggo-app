/**
 * 중고중고 디자인 시스템 — 크림·무신사 스타일 블랙/화이트 선화 톤.
 * 흰 캔버스(#FFFFFF) + 볼드 잉크(#141418) + 중립 서피스(#F6F6F7) + 플랫폼 포인트 컬러.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const color = {
  bg: '#FFFFFF',
  surface: '#F6F6F7',
  surfacePressed: '#ECECEF',
  text: '#141418',
  textSub: '#6B7280',
  textMuted: '#9CA3AF',
  line: '#E5E7EB',
  lineStrong: '#141418',
  accent: '#141418',
  accentSoft: '#F3F4F6',
  onAccent: '#FFFFFF',
  deal: '#059669',
  dealSoft: '#ECFDF5',
  heart: '#EF4444',
  down: '#2563EB',
  up: '#EF4444',
  overlay: 'rgba(20,20,24,0.45)',
  transparent: 'transparent',
} as const;

export interface PlatformStyle {
  label: string;
  solid: string;
  text: string;
  soft: string;
}

export function platformStyle(site: string): PlatformStyle {
  if (site.includes('당근')) return { label: '당근', solid: '#FF6F0F', text: '#E65D00', soft: '#FFF3EC' };
  if (site.includes('번개')) return { label: '번개장터', solid: '#E52528', text: '#D31E21', soft: '#FEECEC' };
  if (site.includes('중고')) return { label: '중고나라', solid: '#00C471', text: '#009E5B', soft: '#E8FBF2' };
  if (site.includes('쿠팡')) return { label: '쿠팡 반품', solid: '#0074E9', text: '#0062C4', soft: '#EBF4FF' };
  return { label: site || '마켓', solid: '#141418', text: '#374151', soft: '#F3F4F6' };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

export const radius = { sm: 8, md: 12, card: 14, sheet: 24, pill: 999 } as const;

export const size = {
  thumb: 72,
  thumbSm: 52,
  control: 50,
  controlSm: 36,
  icon: 22,
  iconSm: 18,
  avatar: 36,
  hairline: 1,
  sparkW: 72,
  sparkH: 32,
  chartH: 180,
  tabBar: 60,
} as const;

const base: TextStyle = { color: color.text, letterSpacing: -0.3 };
export const type = {
  title: { ...base, fontSize: 26, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  h2: { ...base, fontSize: 19, lineHeight: 26, fontWeight: '700', letterSpacing: -0.5 },
  body1: { ...base, fontSize: 16, lineHeight: 23, fontWeight: '600' },
  body2: { ...base, fontSize: 14, lineHeight: 20, fontWeight: '400' },
  caption: { ...base, fontSize: 12, lineHeight: 17, fontWeight: '400', color: color.textSub, letterSpacing: -0.1 },
} satisfies Record<string, TextStyle>;
export type TypeName = keyof typeof type;

export const weight = { regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800' } as const;

export const card: ViewStyle = {
  backgroundColor: color.surface,
  borderRadius: radius.card,
  padding: space.lg,
};

export const cardOutline: ViewStyle = {
  backgroundColor: color.bg,
  borderRadius: radius.card,
  borderWidth: 1,
  borderColor: color.line,
  padding: space.lg,
};

export const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as object;
