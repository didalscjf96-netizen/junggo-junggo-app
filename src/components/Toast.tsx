import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/lib/store';
import { radius, size, space, useTheme, weight } from '@/lib/theme';

export function ToastHost() {
  const { toast } = useStore();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    if (!toast) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 12, duration: 160, useNativeDriver: true }),
      ]).start();
      return;
    }
    opacity.setValue(0);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [toast?.id]);

  if (!toast) return null;

  return (
    <View pointerEvents="none" style={[s.wrap, { bottom: insets.bottom + size.tabBar + 16 }]}>
      <Animated.View
        style={[
          s.pill,
          {
            backgroundColor: isDark ? '#F5F5F7' : '#141418',
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Text style={[s.text, { color: isDark ? '#0E0E11' : '#FFFFFF' }]} numberOfLines={2}>
          {toast.text}
        </Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    alignItems: 'center',
    zIndex: 9999,
  },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radius.pill,
    maxWidth: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    fontSize: 13.5,
    fontWeight: weight.semibold,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
});
