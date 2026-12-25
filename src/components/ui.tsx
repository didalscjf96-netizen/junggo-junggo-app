import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle, Image, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, size, space, type, useTheme, webNoOutline, weight, type TypeName } from '@/lib/theme';
import { pct, won } from '@/lib/format';
import { tapLight, tapSelect } from '@/lib/haptics';
import { CharacterMark } from './Icons';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function T({ v = 'body2', style, children, numberOfLines, muted, sub }: { v?: TypeName; style?: StyleProp<TextStyle>; children: React.ReactNode; numberOfLines?: number; muted?: boolean; sub?: boolean }) {
  const { colors } = useTheme();
  const baseColor = v === 'caption' ? colors.textSub : colors.text;
  return (
    <Text numberOfLines={numberOfLines} style={[type[v], { color: baseColor }, sub && { color: colors.textSub }, muted && { color: colors.textMuted }, style]}>
      {children}
    </Text>
  );
}

export function Icon({ name, size: s = size.icon, tint }: { name: IconName; size?: number; tint?: string }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={s} color={tint ?? colors.text} />;
}

/** 가격 변화: 숫자에만 파랑(내림)/빨강(올림) */
export function Delta({ now, prev, v = 'caption', won: showWon }: { now: number; prev: number; v?: TypeName; won?: boolean }) {
  const { colors } = useTheme();
  if (!now || !prev || now === prev) return null;
  const d = now - prev;
  return (
    <T v={v} style={{ color: d < 0 ? colors.down : colors.up, fontWeight: weight.semibold }}>
      {d < 0 ? '▼' : '▲'} {showWon ? won(Math.abs(d)) : Math.abs(pct(now, prev)) + '%'}
    </T>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ backgroundColor: colors.surface, borderRadius: radius.card, padding: space.lg }, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary', disabled, icon }: { label: string; onPress?: () => void; kind?: 'primary' | 'secondary' | 'outline' | 'text'; disabled?: boolean; icon?: IconName }) {
  const { colors } = useTheme();
  const bg = kind === 'primary' ? colors.accent : kind === 'secondary' ? colors.surface : colors.transparent;
  const fg = kind === 'primary' ? colors.onAccent : kind === 'text' ? colors.textSub : colors.text;
  const border = kind === 'outline' ? { borderWidth: 1, borderColor: colors.line } : undefined;
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { tapLight(); onPress?.(); }}
      style={({ pressed }) => [s.btn, border, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.84 : 1 }]}
      accessibilityRole="button"
    >
      {icon ? <Icon name={icon} size={size.iconSm} tint={fg} /> : null}
      <T v="body1" style={{ color: fg, fontWeight: weight.bold }}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ name, onPress, tint, label }: { name: IconName; onPress?: () => void; tint?: string; label: string }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={() => { tapLight(); onPress?.(); }} hitSlop={space.sm} accessibilityLabel={label} style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: colors.surface }]}>
      <Icon name={name} tint={tint ?? colors.text} />
    </Pressable>
  );
}

export function Segmented<K extends string>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const { colors } = useTheme();
  return (
    <View style={[s.seg, { backgroundColor: colors.surface }]}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            onPress={() => { tapSelect(); onChange(it.key); }}
            style={[s.segItem, on && [s.segOn, { backgroundColor: colors.card, shadowColor: colors.text }]]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <T v="body2" style={{ fontWeight: on ? weight.bold : weight.medium, color: on ? colors.text : colors.textSub }} numberOfLines={1}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Thumb({ uri, dim }: { uri: string | null; dim?: boolean }) {
  const { colors } = useTheme();
  const base = [s.thumb, { backgroundColor: colors.surface, borderColor: colors.line }];
  return uri ? <Image source={{ uri }} style={[...base, dim && { opacity: 0.4 }]} /> : <View style={base} />;
}

/** 목록 한 줄: 썸네일 · 제목 · 가격 · 보조 한 줄 (+ 오른쪽 보조 요소) */
export function Row({ thumb, title, price, priceExtra, sub, right, onPress, dim }: { thumb?: string | null; title: string; price?: string; priceExtra?: React.ReactNode; sub?: string; right?: React.ReactNode; onPress?: () => void; dim?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.surface }]}>
      {thumb !== undefined ? <Thumb uri={thumb} dim={dim} /> : null}
      <View style={s.rowBody}>
        <T v="body2" numberOfLines={1} style={dim && { color: colors.textMuted }}>{title}</T>
        {price ? (
          <View style={s.priceLine}>
            <T v="body1" style={[{ fontWeight: weight.bold }, dim && { color: colors.textMuted }]}>{price}</T>
            {priceExtra}
          </View>
        ) : null}
        {sub ? <T v="caption" numberOfLines={1}>{sub}</T> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={s.secHead}>
      <T v="h2">{title}</T>
      {action ? <Pressable onPress={onAction} hitSlop={space.sm}><T v="caption" style={{ color: colors.textSub, fontWeight: weight.semibold }}>{action}</T></Pressable> : null}
    </View>
  );
}

export function ListItem({ title, sub, value, onPress, icon, right }: { title: string; sub?: string; value?: string; onPress?: () => void; icon?: IconName; right?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress ? () => { tapLight(); onPress(); } : undefined} disabled={!onPress} style={({ pressed }) => [s.item, pressed && { backgroundColor: colors.surface }]}>
      {icon ? <Icon name={icon} tint={colors.text} /> : null}
      <View style={{ flex: 1 }}>
        <T v="body2" style={{ fontWeight: weight.medium }}>{title}</T>
        {sub ? <T v="caption" style={{ marginTop: 2 }}>{sub}</T> : null}
      </View>
      {value ? <T v="body2" sub numberOfLines={1}>{value}</T> : null}
      {right ?? (onPress ? <Icon name="chevron-forward-outline" size={size.iconSm} tint={colors.textMuted} /> : null)}
    </Pressable>
  );
}

export function SwitchItem({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <View style={s.item}>
      <View style={{ flex: 1 }}>
        <T v="body2" style={{ fontWeight: weight.medium }}>{title}</T>
        {sub ? <T v="caption">{sub}</T> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => { tapSelect(); onChange(v); }}
        trackColor={{ true: colors.accent, false: colors.line }}
        thumbColor={colors.onAccent}
        {...({ activeThumbColor: colors.onAccent } as object)}
      />
    </View>
  );
}

export function Option({ label, sub, selected, onPress }: { label: string; sub?: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={() => { tapSelect(); onPress(); }} style={({ pressed }) => [s.item, pressed && { backgroundColor: colors.surface }]} accessibilityState={{ selected }}>
      <T v="body2" style={{ flex: 1, fontWeight: selected ? weight.bold : weight.regular }}>{label}</T>
      {sub ? <T v="caption">{sub}</T> : null}
      <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={size.icon} tint={selected ? colors.accent : colors.line} />
    </Pressable>
  );
}

export function Field(props: TextInputProps & { icon?: IconName; big?: boolean; bordered?: boolean; trailing?: React.ReactNode }) {
  const { icon, big, bordered, trailing, style, ...rest } = props;
  const { colors } = useTheme();
  return (
    <View style={[s.field, { backgroundColor: colors.surface }, big && s.fieldBig, bordered && { backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.lineStrong }]}>
      {icon ? <Icon name={icon} size={20} tint={bordered ? colors.text : colors.textMuted} /> : null}
      <TextInput placeholderTextColor={colors.textMuted} {...rest} style={[type.body2, { flex: 1, fontSize: 15, fontWeight: weight.regular, height: '100%', color: colors.text }, webNoOutline, style]} />
      {trailing}
    </View>
  );
}

export function Empty({ title, sub, action, onAction }: { title: string; sub?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.empty}>
      <T v="body1" style={{ textAlign: 'center' }}>{title}</T>
      {sub ? <T v="caption" style={{ textAlign: 'center', marginTop: space.xs }}>{sub}</T> : null}
      {action ? <View style={{ marginTop: space.lg, alignSelf: 'stretch' }}><Button label={action} kind="outline" onPress={onAction} /></View> : null}
    </View>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[s.overlay, { backgroundColor: colors.overlay }]} onPress={onClose} />
      <View style={[s.sheet, { backgroundColor: colors.bg, paddingBottom: insets.bottom + space.lg }]}>
        <View style={[s.grabber, { backgroundColor: colors.line }]} />
        <View style={s.sheetHead}>
          <T v="h2">{title}</T>
          <IconButton name="close-outline" label="닫기" onPress={onClose} />
        </View>
        {children}
      </View>
    </Modal>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 8, backgroundColor: colors.surface }} />;
}

export function Logo({ size: n = 34 }: { size?: number }) {
  return <CharacterMark size={n} />;
}

const s = StyleSheet.create({
  btn: { height: size.control, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg },
  iconBtn: { width: size.controlSm, height: size.controlSm, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 3 },
  segItem: { flex: 1, height: size.controlSm, borderRadius: radius.sm + 1, alignItems: 'center', justifyContent: 'center' },
  segOn: { shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  thumb: { width: size.thumb, height: size.thumb, borderRadius: radius.md, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.md },
  rowBody: { flex: 1, gap: 3 },
  priceLine: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, minHeight: size.control, paddingVertical: space.md },
  field: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: size.control, borderRadius: radius.md, paddingHorizontal: space.md },
  fieldBig: { height: 48, borderRadius: radius.md },
  empty: { alignItems: 'center', paddingVertical: space.xl * 2, paddingHorizontal: space.xl },
  overlay: { flex: 1 },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: space.sm, maxHeight: '85%' },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: radius.pill },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.sm },
});
