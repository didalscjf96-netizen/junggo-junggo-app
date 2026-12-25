import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useTheme } from '@/lib/theme';
import { useStore } from '@/lib/store';

// iOS 네이티브 런치 화면(expo-splash-screen, imageWidth 220)과 같은 크기·위치로 그려서 넘어올 때 튀지 않게 해요
const ICON_SIZE = 220;
const HOLD_MS = 750;
const EXIT_MS = 320;
const MAX_WAIT_FOR_STORE_MS = 1500;

const ICON = require('../../assets/splash-icon.png');

function LoadingDots({ color, reduceMotion }: { color: string; reduceMotion: boolean }) {
  const dots = useRef([new Animated.Value(0.3), new Animated.Value(0.3), new Animated.Value(0.3)]).current;
  useEffect(() => {
    if (reduceMotion) {
      dots.forEach((d) => d.setValue(0.6));
      return;
    }
    const loops = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(d, { toValue: 1, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(d, { toValue: 0.3, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.delay((2 - i) * 150),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots, reduceMotion]);
  return (
    <View style={styles.dots} pointerEvents="none">
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              backgroundColor: color,
              opacity: d,
              transform: [{ translateY: d.interpolate({ inputRange: [0.3, 1], outputRange: [0, -3] }) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

/** 앱을 처음 열 때 한 번만 보이는 로고 로딩 화면 */
export function SplashIntro() {
  const { isDark, colors } = useTheme();
  const { ready } = useStore();
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [storeTimedOut, setStoreTimedOut] = useState(false);
  const overlay = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;
  const dotsIn = useRef(new Animated.Value(0)).current;
  const started = useRef(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduceMotion(v))
      .catch(() => {});
    const t = setTimeout(() => setStoreTimedOut(true), MAX_WAIT_FOR_STORE_MS);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);

  // 저장된 테마 설정을 읽은 뒤에 네이티브 스플래시를 내려서 다크 모드에서 흰 화면이 번쩍이지 않게 해요
  const settled = ready || storeTimedOut;
  useEffect(() => {
    if (!settled || started.current) return;
    started.current = true;
    SplashScreen.hideAsync().catch(() => {});
    Animated.timing(dotsIn, { toValue: 1, duration: reduceMotion ? 0 : 260, delay: reduceMotion ? 0 : 80, useNativeDriver: true }).start();
    const hold = setTimeout(() => {
      setExiting(true);
      const dur = reduceMotion ? 180 : EXIT_MS;
      Animated.parallel([
        Animated.timing(overlay, { toValue: 0, duration: dur, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(exitScale, { toValue: reduceMotion ? 1 : 1.03, duration: dur, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start(() => setVisible(false));
    }, HOLD_MS);
    return () => clearTimeout(hold);
  }, [settled, reduceMotion, dotsIn, overlay, exitScale]);

  if (!visible) return null;

  const bg = isDark ? colors.bg : '#FFFFFF';
  const icon = <Image source={ICON} style={styles.icon} resizeMode="contain" fadeDuration={0} accessibilityIgnoresInvertColors />;

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: bg, opacity: overlay }]}
    >
      <Animated.View style={[styles.center, { transform: [{ scale: exitScale }] }]}>
        <View style={styles.logoBox}>
          {isDark ? <View style={styles.badge}>{icon}</View> : icon}
          <Animated.View pointerEvents="none" style={[styles.dotsWrap, { opacity: dotsIn }]}>
            <LoadingDots color={isDark ? '#8E8E99' : '#B9B9C2'} reduceMotion={reduceMotion} />
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 9999, elevation: 9999 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  logoBox: { alignItems: 'center', justifyContent: 'center' },
  dotsWrap: { position: 'absolute', top: '100%', left: -60, right: -60 },
  badge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 점은 아이콘 아래에 절대 위치로 둬서 아이콘 중심이 네이티브 런치 화면처럼 화면 정중앙에 오게 해요
  dots: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 22, flexDirection: 'row', gap: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
