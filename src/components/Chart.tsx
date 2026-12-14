import React, { useMemo, useState } from 'react';
import { Pressable, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import type { HistoryPoint } from '@/lib/api';
import { color, size, space } from '@/lib/theme';
import { md } from '@/lib/format';
import { T } from './ui';

const path = (pts: { x: number; y: number }[]) => pts.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');

/** 추적 목록의 작은 시세선 (회색 한 줄) */
export function Sparkline({ points }: { points: number[] }) {
  const w = size.sparkW, h = size.sparkH, pad = space.xs / 2;
  const v = points.filter((x) => x > 0);
  if (v.length < 2) return <View style={{ width: w, height: h }} />;
  const lo = Math.min(...v), hi = Math.max(...v);
  const xy = v.map((y, i) => ({ x: pad + (i / (v.length - 1)) * (w - pad * 2), y: hi === lo ? h / 2 : pad + (1 - (y - lo) / (hi - lo)) * (h - pad * 2) }));
  return (
    <Svg width={w} height={h}>
      <Path d={path(xy)} stroke={color.textMuted} strokeWidth={1.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** 상세 그래프: 시세(중앙값) 한 줄 + 옅은 면 + 목표가 점선. 누르면 그 날 값을 onSelect로 알려요. */
export function PriceChart({ points, target, onSelect }: { points: HistoryPoint[]; target?: number | null; onSelect?: (p: HistoryPoint | null) => void }) {
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const h = size.chartH, pad = space.md;
  const g = useMemo(() => {
    if (!w || !points.length) return null;
    const vals = points.map((p) => p.median);
    if (target) vals.push(target);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi === lo) { hi *= 1.05; lo *= 0.95; }
    const n = points.length;
    const x = (i: number) => (n === 1 ? w / 2 : (i / (n - 1)) * (w - pad) + pad / 2);
    const y = (v: number) => pad + (1 - (v - lo) / (hi - lo)) * (h - pad * 2);
    return { x, y, xy: points.map((p, i) => ({ x: x(i), y: y(p.median) })) };
  }, [w, points, target]);

  const press = (e: GestureResponderEvent) => {
    if (!g) return;
    const lx = e.nativeEvent.locationX;
    let best = 0;
    g.xy.forEach((p, i) => { if (Math.abs(p.x - lx) < Math.abs(g.xy[best].x - lx)) best = i; });
    const next = sel === best ? null : best;
    setSel(next);
    onSelect?.(next == null ? null : points[next]);
  };

  return (
    <View>
      <Pressable onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} onPress={press} style={{ height: h }}>
        {g ? (
          <Svg width={w} height={h}>
            <Defs>
              <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color.accent} stopOpacity={0.14} />
                <Stop offset="1" stopColor={color.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={path(g.xy) + ` L${g.xy[g.xy.length - 1].x} ${h} L${g.xy[0].x} ${h} Z`} fill="url(#area)" />
            {target ? <Line x1={0} x2={w} y1={g.y(target)} y2={g.y(target)} stroke={color.textMuted} strokeWidth={1} strokeDasharray="3 4" /> : null}
            <Path d={path(g.xy)} stroke={color.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {sel != null ? (
              <>
                <Line x1={g.xy[sel].x} x2={g.xy[sel].x} y1={0} y2={h} stroke={color.line} strokeWidth={1} />
                <Circle cx={g.xy[sel].x} cy={g.xy[sel].y} r={space.xs + 1} fill={color.bg} stroke={color.accent} strokeWidth={2} />
              </>
            ) : (
              <Circle cx={g.xy[g.xy.length - 1].x} cy={g.xy[g.xy.length - 1].y} r={space.xs} fill={color.accent} />
            )}
          </Svg>
        ) : null}
      </Pressable>
      {points.length ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
          <T v="caption" muted>{md(points[0].t)}</T>
          {target ? <T v="caption" muted>- - 목표가</T> : null}
          <T v="caption" muted>{md(points[points.length - 1].t)}</T>
        </View>
      ) : null}
    </View>
  );
}
