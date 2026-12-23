/**
 * 크림·무신사 톤 모노크롬 선화 SVG 아이콘 & B안 훔쳐보는 캐릭터 마크.
 */
import React from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { color } from '@/lib/theme';

/** B안 앱 아이콘의 흰 배경 + 검정 선화 훔쳐보는 캐릭터 */
export function CharacterMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id="charClip">
          <Rect x="2" y="2" width="96" height="96" rx="24" />
        </ClipPath>
      </Defs>
      <Rect x="2" y="2" width="96" height="96" rx="24" fill="#FFFFFF" stroke="#141418" strokeWidth="4" />
      <G clipPath="url(#charClip)">
        <G transform="translate(50, 84)">
          <Circle cx="0" cy="0" r="46" fill="#FFFFFF" stroke="#141418" strokeWidth="5.5" />
          <G transform="translate(4, -22) rotate(-16)">
            <Rect x="-14" y="-10" width="9" height="21" rx="4.5" fill="#141418" />
            <Rect x="5" y="-10.5" width="8.5" height="20" rx="4.25" fill="#141418" />
          </G>
        </G>
      </G>
    </Svg>
  );
}

/** 홈페이지·히어로용 대형 B안 훔쳐보는 선화 캐릭터 (웹사이트 JJC와 동일 비율) */
export function HeroCharacterMark({ width = 128 }: { width?: number }) {
  const height = Math.round((width * 734) / 1024);
  return (
    <Svg width={width} height={height} viewBox="0 290 1024 734">
      <Circle cx="512" cy="815" r="480" fill="#FFFFFF" stroke="#141418" strokeWidth="40" />
      <G transform="translate(548 597) rotate(-18)">
        <Rect x="-130" y="-92" width="84" height="196" rx="42" fill="#141418" />
        <Rect x="56" y="-98" width="76" height="190" rx="38" fill="#141418" />
      </G>
    </Svg>
  );
}

/** 홈 탭 아이콘 — 깔끔한 모노크롬 선화 */
export function HomeTabIcon({ active, tint = color.text, size = 22 }: { active?: boolean; tint?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 10.5L12 3.5L20.5 10.5V19.5C20.5 20.05 20.05 20.5 19.5 20.5H14.5V14.5H9.5V20.5H4.5C3.95 20.5 3.5 20.05 3.5 19.5V10.5Z"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        fill={active ? tint : 'none'}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {active ? <Rect x="9.8" y="14.5" width="4.4" height="6.5" fill="#FFFFFF" /> : null}
    </Svg>
  );
}

/** 추적/찜 탭 아이콘 — 북마크·하트 선화 */
export function TrackTabIcon({ active, tint = color.text, size = 22 }: { active?: boolean; tint?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.2C12 20.2 4 15.1 4 9.2C4 6.4 6.2 4.3 8.8 4.3C10.3 4.3 11.4 5 12 6C12.6 5 13.7 4.3 15.2 4.3C17.8 4.3 20 6.4 20 9.2C20 15.1 12 20.2 12 20.2Z"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        fill={active ? tint : 'none'}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 알림 탭 아이콘 — 심플 벨 선화 */
export function AlertsTabIcon({ active, tint = color.text, size = 22 }: { active?: boolean; tint?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 9.5C18 6.2 15.3 3.5 12 3.5C8.7 3.5 6 6.2 6 9.5C6 14.5 3.8 16.5 3.8 16.5H20.2C20.2 16.5 18 14.5 18 9.5Z"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        fill={active ? tint : 'none'}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d="M9.8 19.5C10.3 20.4 11.1 21 12 21C12.9 21 13.7 20.4 14.2 19.5"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 설정 탭 아이콘 — 마이/슬라이더 선화 */
export function SettingsTabIcon({ active, tint = color.text, size = 22 }: { active?: boolean; tint?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="8.2"
        r="3.7"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        fill={active ? tint : 'none'}
      />
      <Path
        d="M4.5 19.8C4.8 16.2 8 14.2 12 14.2C16 14.2 19.2 16.2 19.5 19.8"
        stroke={tint}
        strokeWidth={active ? 2.1 : 1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 이미지 없는 매물의 플레이스홀더 선화 아이콘 */
export function EmptyPhotoIcon({ size = 32, tint = '#CBD5E1' }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="5" width="18" height="14" rx="3" stroke={tint} strokeWidth="1.6" />
      <Circle cx="9" cy="10" r="1.6" stroke={tint} strokeWidth="1.5" />
      <Path d="M4.5 17L9.5 12.5L13 15.5L16 13L19.5 17" stroke={tint} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
