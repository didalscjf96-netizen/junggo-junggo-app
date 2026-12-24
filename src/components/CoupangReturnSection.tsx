import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  COUPANG_CATEGORIES,
  COUPANG_DISCLOSURE,
  COUPANG_PARTNER_FALLBACK,
  openCoupangPartnerUrl,
  type CoupangReturnItem,
} from '@/lib/coupang';
import { color, platformStyle, radius, space } from '@/lib/theme';
import { won } from '@/lib/format';
import { Sheet, T } from '@/components/ui';
import { EmptyPhotoIcon } from './Icons';

export interface CoupangReturnSectionProps {
  query: string;
  items: CoupangReturnItem[];
  loading: boolean;
  onSelectCategory?: (q: string) => void;
}

export function CoupangReturnSection({
  query,
  items,
  loading,
  onSelectCategory,
}: CoupangReturnSectionProps) {
  const [selected, setSelected] = useState<CoupangReturnItem | null>(null);
  const pf = platformStyle('쿠팡 반품');

  const pairs: CoupangReturnItem[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push(items.slice(i, i + 2));
  }

  return (
    <View style={s.wrap}>
      {loading ? (
        <View style={s.loadingBox}>
          <ActivityIndicator color={color.text} />
          <T v="body2" sub style={{ marginTop: space.md }}>
            쿠팡 반품마켓에서 ‘{query}’ 찾는 중이에요
          </T>
        </View>
      ) : items.length > 0 ? (
        <>
          <View style={s.metaRow}>
            <Text style={s.metaText}>
              쿠팡 반품 낮은 가격순 · {items.length}건 (중고 시세와 별도)
            </Text>
          </View>
          <View style={s.grid}>
            {pairs.map((pair, idx) => (
              <View key={pair[0].id + idx} style={s.gridRow}>
                {pair.map((it) => (
                  <View key={it.id} style={s.gridCell}>
                    <Pressable
                      onPress={() => setSelected(it)}
                      style={({ pressed }) => [s.card, pressed && { opacity: 0.86 }]}
                    >
                      <View style={s.photoWrap}>
                        {it.image ? (
                          <Image source={{ uri: it.image }} style={s.photo} resizeMode="cover" />
                        ) : (
                          <View style={s.photoEmpty}>
                            <EmptyPhotoIcon size={30} tint="#CBD5E1" />
                          </View>
                        )}
                        <View style={s.pfBadge}>
                          <View style={[s.pfDot, { backgroundColor: pf.solid }]} />
                          <Text style={[s.pfText, { color: pf.text }]} numberOfLines={1}>
                            {it.grade}
                          </Text>
                        </View>
                        {it.discountPct && it.discountPct > 0 ? (
                          <View style={s.dealBadge}>
                            <Text style={s.dealText}>-{it.discountPct}%</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={s.body}>
                        <Text style={s.title} numberOfLines={2}>
                          {it.title}
                        </Text>
                        <Text style={s.price} numberOfLines={1}>
                          {won(it.price)}
                        </Text>
                        {it.originalPrice ? (
                          <Text style={s.origPrice} numberOfLines={1}>
                            정가 {won(it.originalPrice)}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  </View>
                ))}
                {pair.length === 1 ? <View style={s.gridCell} /> : null}
              </View>
            ))}
          </View>
          <View style={s.moreWrap}>
            <Pressable
              onPress={() => openCoupangPartnerUrl(COUPANG_PARTNER_FALLBACK)}
              style={({ pressed }) => [s.outlineBtn, pressed && { opacity: 0.82 }]}
            >
              <Text style={s.outlineBtnText}>쿠팡 반품마켓에서 더 보기</Text>
              <Ionicons name="open-outline" size={15} color={color.text} />
            </Pressable>
          </View>
        </>
      ) : (
        <View style={s.fallbackCard}>
          <View style={s.fallbackHead}>
            <Text style={s.fallbackTitle}>쿠팡 반품마켓</Text>
            <View style={s.fallbackPill}>
              <Text style={s.fallbackPillText}>중고 시세와 별도</Text>
            </View>
          </View>
          <Text style={s.fallbackSub}>
            ‘{query}’ 반품·미개봉 특가를 쿠팡에서 바로 확인할 수 있어요
          </Text>
          <Pressable
            onPress={() => openCoupangPartnerUrl(COUPANG_PARTNER_FALLBACK)}
            style={({ pressed }) => [s.primaryBtn, pressed && { opacity: 0.85 }]}
          >
            <Text style={s.primaryBtnText}>쿠팡 반품마켓에서 바로 보기</Text>
            <Ionicons name="open-outline" size={15} color="#FFFFFF" />
          </Pressable>
          <View style={s.catChips}>
            {COUPANG_CATEGORIES.map((c) => (
              <Pressable
                key={c.label}
                onPress={() =>
                  onSelectCategory
                    ? onSelectCategory(c.q)
                    : openCoupangPartnerUrl(COUPANG_PARTNER_FALLBACK)
                }
                style={({ pressed }) => [s.catChip, pressed && { backgroundColor: color.surfacePressed }]}
              >
                <Text style={s.catChipText}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Text style={s.disclosure}>{COUPANG_DISCLOSURE}</Text>

      <Sheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        title="쿠팡 반품 상품"
      >
        {selected ? (
          <View style={s.sheetBody}>
            <View style={s.sheetTop}>
              {selected.image ? (
                <Image source={{ uri: selected.image }} style={s.sheetPhoto} resizeMode="cover" />
              ) : (
                <View style={[s.sheetPhoto, s.photoEmpty]}>
                  <EmptyPhotoIcon size={28} tint="#CBD5E1" />
                </View>
              )}
              <View style={{ flex: 1, gap: 6 }}>
                <View style={s.sheetBadgeRow}>
                  <View style={[s.gradeTag, { backgroundColor: pf.soft }]}>
                    <Text style={[s.gradeTagText, { color: pf.text }]}>{selected.grade}</Text>
                  </View>
                  {selected.discountPct ? (
                    <View style={s.discTag}>
                      <Text style={s.discTagText}>-{selected.discountPct}%</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={s.sheetTitle} numberOfLines={3}>
                  {selected.title}
                </Text>
                <View style={s.sheetPriceRow}>
                  <Text style={s.sheetPrice}>{won(selected.price)}</Text>
                  {selected.originalPrice ? (
                    <Text style={s.sheetOrig}>{won(selected.originalPrice)}</Text>
                  ) : null}
                </View>
              </View>
            </View>
            <Pressable
              onPress={() => {
                const target = selected.partnerUrl;
                setSelected(null);
                openCoupangPartnerUrl(target);
              }}
              style={({ pressed }) => [s.primaryBtn, { marginTop: 18 }, pressed && { opacity: 0.85 }]}
            >
              <Text style={s.primaryBtnText}>쿠팡에서 구매하기</Text>
              <Ionicons name="open-outline" size={16} color="#FFFFFF" />
            </Pressable>
            <Text style={[s.disclosure, { paddingHorizontal: 0, marginTop: 12 }]}>
              {COUPANG_DISCLOSURE}
            </Text>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingBottom: space.xl * 2 },
  loadingBox: { alignItems: 'center', paddingVertical: space.xl * 2.5, paddingHorizontal: space.lg },
  metaRow: { paddingHorizontal: space.lg, paddingBottom: 12 },
  metaText: { fontSize: 12, color: color.textSub },
  grid: { paddingHorizontal: space.lg, gap: 20 },
  gridRow: { flexDirection: 'row', gap: 12 },
  gridCell: { flex: 1 },
  card: { flex: 1 },
  photoWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.card,
    backgroundColor: color.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  pfBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  pfDot: { width: 6, height: 6, borderRadius: 3 },
  pfText: { fontSize: 10.5, fontWeight: '700', letterSpacing: -0.2 },
  dealBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: color.text,
  },
  dealText: { fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.2 },
  body: { paddingTop: 9, gap: 3 },
  title: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: color.text, letterSpacing: -0.2 },
  price: { fontSize: 16, lineHeight: 20, fontWeight: '800', color: color.text, letterSpacing: -0.4, marginTop: 2 },
  origPrice: { fontSize: 11.5, color: color.textMuted, textDecorationLine: 'line-through' },
  moreWrap: { paddingHorizontal: space.lg, marginTop: 20 },
  outlineBtn: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    backgroundColor: color.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '700', color: color.text },
  fallbackCard: {
    marginHorizontal: space.lg,
    padding: 18,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: color.lineStrong,
    backgroundColor: color.bg,
  },
  fallbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fallbackTitle: { fontSize: 16, fontWeight: '800', color: color.text, letterSpacing: -0.4 },
  fallbackPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.lineStrong,
    backgroundColor: color.surface,
  },
  fallbackPillText: { fontSize: 11, fontWeight: '700', color: color.text },
  fallbackSub: { fontSize: 13.5, lineHeight: 19, color: color.textSub, marginBottom: 14 },
  primaryBtn: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: color.text,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' },
  catChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.bg,
  },
  catChipText: { fontSize: 12.5, fontWeight: '600', color: color.text },
  disclosure: {
    paddingHorizontal: space.lg,
    marginTop: 16,
    fontSize: 11,
    lineHeight: 16,
    color: color.textMuted,
  },
  sheetBody: { paddingHorizontal: space.xl, paddingBottom: space.lg },
  sheetTop: { flexDirection: 'row', gap: 14 },
  sheetPhoto: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: color.surface },
  sheetBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gradeTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  gradeTagText: { fontSize: 11, fontWeight: '700' },
  discTag: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: color.text },
  discTagText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  sheetTitle: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: color.text },
  sheetPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  sheetPrice: { fontSize: 19, fontWeight: '800', color: color.text, letterSpacing: -0.5 },
  sheetOrig: { fontSize: 13, color: color.textMuted, textDecorationLine: 'line-through' },
});
