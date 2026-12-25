/**
 * 중고중고 디자인 시스템 — 크림·무신사 스타일 블랙/화이트 선화 톤 (라이트 + 다크 모드 지원)
 */
import React, { createContext, useContext, useMemo } from 'react';
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  card: string;
  surface: string;
  surfacePressed: string;
  text: string;
  textSub: string;
  textMuted: string;
  line: string;
  lineStrong: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  deal: string;
  dealSoft: string;
  heart: string;
  down: string;
  up: string;
  overlay: string;
  transparent: string;
}

export const lightColors: ThemeColors = {
  bg: '#FFFFFF',
  card: '#FFFFFF',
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
};

export const darkColors: ThemeColors = {
  bg: '#0E0E11',
  card: '#16161B',
  surface: '#1C1C22',
  surfacePressed: '#26262E',
  text: '#F5F5F7',
  textSub: '#A1A1AA',
  textMuted: '#71717A',
  line: '#27272F',
  lineStrong: '#F5F5F7',
  accent: '#F5F5F7',
  accentSoft: '#23232B',
  onAccent: '#0E0E11',
  deal: '#34D399',
  dealSoft: '#064E3B',
  heart: '#F87171',
  down: '#60A5FA',
  up: '#F87171',
  overlay: 'rgba(0,0,0,0.68)',
  transparent: 'transparent',
};

/** 레거시 정적 참조용 기본 라이트 팔레트 */
export const color = lightColors;

export interface PlatformStyle {
  label: string;
  solid: string;
  text: string;
  soft: string;
}

export function platformStyle(site: string, isDark = false): PlatformStyle {
  if (site.includes('당근')) return { label: '당근', solid: '#FF6F0F', text: isDark ? '#FF8F40' : '#E65D00', soft: isDark ? '#2E1A0C' : '#FFF3EC' };
  if (site.includes('번개')) return { label: '번개장터', solid: '#E52528', text: isDark ? '#FF6B6E' : '#D31E21', soft: isDark ? '#2F1415' : '#FEECEC' };
  if (site.includes('중고')) return { label: '중고나라', solid: '#00C471', text: isDark ? '#34D399' : '#009E5B', soft: isDark ? '#0B2B1D' : '#E8FBF2' };
  if (site.includes('쿠팡')) return { label: '쿠팡 반품', solid: '#0074E9', text: isDark ? '#60A5FA' : '#0062C4', soft: isDark ? '#0D223A' : '#EBF4FF' };
  return { label: site || '마켓', solid: isDark ? '#F5F5F7' : '#141418', text: isDark ? '#D4D4D8' : '#374151', soft: isDark ? '#23232B' : '#F3F4F6' };
}

interface ThemeCtxValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  platformStyle: (site: string) => PlatformStyle;
}

const ThemeCtx = createContext<ThemeCtxValue>({
  mode: 'system',
  isDark: false,
  colors: lightColors,
  platformStyle: (site: string) => platformStyle(site, false),
});

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: React.ReactNode }) {
  const sys = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && sys === 'dark');
  const value = useMemo<ThemeCtxValue>(
    () => ({
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      platformStyle: (site: string) => platformStyle(site, isDark),
    }),
    [mode, isDark],
  );
  return React.createElement(ThemeCtx.Provider, { value }, children);
}

export function useTheme(): ThemeCtxValue {
  return useContext(ThemeCtx);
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
