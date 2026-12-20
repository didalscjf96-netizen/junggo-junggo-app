import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle, Image, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { card, color, radius, size, space, type, webNoOutline, weight, type TypeName } from '@/lib/theme';
import { pct, won } from '@/lib/format';
import { CharacterMark } from './Icons';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function T({ v = 'body2', style, children, numberOfLines, muted, sub }: { v?: TypeName; style?: StyleProp<TextStyle>; children: React.ReactNode; numberOfLines?: number; muted?: boolean; sub?: boolean }) {
  return (
    <Text numberOfLines={numberOfLines} style={[type[v], sub && { color: color.textSub }, muted && { color: color.textMuted }, style]}>
      {children}
    </Text>
  );
}

export function Icon({ name, size: s = size.icon, tint = color.text }: { name: IconName; size?: number; tint?: string }) {
  return <Ionicons name={name} size={s} color={tint} />;
}

/** 가격 변화: 숫자에만 파랑(내림)/빨강(올림) */
export function Delta({ now, prev, v = 'caption', won: showWon }: { now: number; prev: number; v?: TypeName; won?: boolean }) {
  if (!now || !prev || now === prev) return null;
  const d = now - prev;
  return (
    <T v={v} style={{ color: d < 0 ? color.down : color.up, fontWeight: weight.semibold }}>
      {d < 0 ? '▼' : '▲'} {showWon ? won(Math.abs(d)) : Math.abs(pct(now, prev)) + '%'}
    </T>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[card, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary', disabled, icon }: { label: string; onPress?: () => void; kind?: 'primary' | 'secondary' | 'outline' | 'text'; disabled?: boolean; icon?: IconName }) {
  const bg = kind === 'primary' ? color.accent : kind === 'secondary' ? color.surface : color.transparent;
  const fg = kind === 'primary' ? color.onAccent : kind === 'text' ? color.textSub : color.text;
  const border = kind === 'outline' ? { borderWidth: 1, borderColor: color.line } : undefined;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, border, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.84 : 1 }]}
      accessibilityRole="button"
    >
      {icon ? <Icon name={icon} size={size.iconSm} tint={fg} /> : null}
      <T v="body1" style={{ color: fg, fontWeight: weight.bold }}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ name, onPress, tint = color.text, label }: { name: IconName; onPress?: () => void; tint?: string; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={space.sm} accessibilityLabel={label} style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: color.surface }]}>
      <Icon name={name} tint={tint} />
    </Pressable>
  );
}

export function Segmented<K extends string>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={s.seg}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} style={[s.segItem, on && s.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <T v="body2" style={{ fontWeight: on ? weight.bold : weight.medium, color: on ? color.text : color.textSub }} numberOfLines={1}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Thumb({ uri, dim }: { uri: string | null; dim?: boolean }) {
  return uri ? <Image source={{ uri }} style={[s.thumb, dim && { opacity: 0.4 }]} /> : <View style={s.thumb} />;
}

/** 목록 한 줄: 썸네일 · 제목 · 가격 · 보조 한 줄 (+ 오른쪽 보조 요소) */
export function Row({ thumb, title, price, priceExtra, sub, right, onPress, dim }: { thumb?: string | null; title: string; price?: string; priceExtra?: React.ReactNode; sub?: string; right?: React.ReactNode; onPress?: () => void; dim?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: color.surface }]}>
      {thumb !== undefined ? <Thumb uri={thumb} dim={dim} /> : null}
      <View style={s.rowBody}>
        <T v="body2" numberOfLines={1} style={dim && { color: color.textMuted }}>{title}</T>
        {price ? (
          <View style={s.priceLine}>
            <T v="body1" style={[{ fontWeight: weight.bold }, dim && { color: color.textMuted }]}>{price}</T>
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
  return (
    <View style={s.secHead}>
      <T v="h2">{title}</T>
      {action ? <Pressable onPress={onAction} hitSlop={space.sm}><T v="caption" style={{ color: color.textSub, fontWeight: weight.semibold }}>{action}</T></Pressable> : null}
    </View>
  );
}

export function ListItem({ title, value, onPress, icon, right }: { title: string; value?: string; onPress?: () => void; icon?: IconName; right?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.item, pressed && { backgroundColor: color.surface }]}>
      {icon ? <Icon name={icon} tint={color.text} /> : null}
      <T v="body2" style={{ flex: 1, fontWeight: weight.medium }}>{title}</T>
      {value ? <T v="body2" sub numberOfLines={1}>{value}</T> : null}
      {right ?? (onPress ? <Icon name="chevron-forward-outline" size={size.iconSm} tint={color.textMuted} /> : null)}
    </Pressable>
  );
}

export function SwitchItem({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.item}>
      <View style={{ flex: 1 }}>
        <T v="body2" style={{ fontWeight: weight.medium }}>{title}</T>
        {sub ? <T v="caption">{sub}</T> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color.accent, false: color.line }} thumbColor={color.bg} {...({ activeThumbColor: color.bg } as object)} />
    </View>
  );
}

export function Option({ label, sub, selected, onPress }: { label: string; sub?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.item, pressed && { backgroundColor: color.surface }]} accessibilityState={{ selected }}>
      <T v="body2" style={{ flex: 1, fontWeight: selected ? weight.bold : weight.regular }}>{label}</T>
      {sub ? <T v="caption">{sub}</T> : null}
      <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={size.icon} tint={selected ? color.accent : color.line} />
    </Pressable>
  );
}

export function Field(props: TextInputProps & { icon?: IconName; big?: boolean; bordered?: boolean; trailing?: React.ReactNode }) {
  const { icon, big, bordered, trailing, style, ...rest } = props;
  return (
    <View style={[s.field, big && s.fieldBig, bordered && s.fieldBordered]}>
      {icon ? <Icon name={icon} size={20} tint={bordered ? color.text : color.textMuted} /> : null}
      <TextInput placeholderTextColor={color.textMuted} {...rest} style={[type.body2, { flex: 1, fontSize: 15, fontWeight: weight.regular, height: '100%' }, webNoOutline, style]} />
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
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={s.grabber} />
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
  return <View style={{ height: 8, backgroundColor: color.surface }} />;
}

export function Logo({ size: n = 34 }: { size?: number }) {
  return <CharacterMark size={n} />;
}

const s = StyleSheet.create({
  btn: { height: size.control, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg },
  iconBtn: { width: size.controlSm, height: size.controlSm, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', backgroundColor: color.surface, borderRadius: radius.md, padding: 3 },
  segItem: { flex: 1, height: size.controlSm, borderRadius: radius.sm + 1, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.bg, shadowColor: color.text, shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  thumb: { width: size.thumb, height: size.thumb, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.md },
  rowBody: { flex: 1, gap: 3 },
  priceLine: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, minHeight: size.control, paddingVertical: space.md },
  field: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: size.control, borderRadius: radius.md, backgroundColor: color.surface, paddingHorizontal: space.md },
  fieldBig: { height: 48, borderRadius: radius.md },
  fieldBordered: { backgroundColor: color.bg, borderWidth: 1.5, borderColor: color.lineStrong },
  empty: { alignItems: 'center', paddingVertical: space.xl * 2, paddingHorizontal: space.xl },
  overlay: { flex: 1, backgroundColor: color.overlay },
  sheet: { backgroundColor: color.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: space.sm, maxHeight: '85%' },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: radius.pill, backgroundColor: color.line },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.sm },
});
