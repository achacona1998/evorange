import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { colors } from './theme';

export const Card = ({ children }: { children: React.ReactNode }) => <View style={s.card}>{children}</View>;
export const Btn = ({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'danger' | 'ghost' }) => (
  <Pressable onPress={onPress} style={[s.btn, kind === 'danger' && { backgroundColor: colors.crit }, kind === 'ghost' && { backgroundColor: colors.card }]}>
    <Text style={s.btnText}>{label}</Text>
  </Pressable>
);
export const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <View style={s.barBg}><View style={[s.barFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} /></View>
);
export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={s.muted}>{children}</Text>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 16, gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 8 },
  btn: { backgroundColor: colors.accent, paddingVertical: 18, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14 },
  big: { color: colors.text, fontSize: 44, fontWeight: '800' },
  text: { color: colors.text, fontSize: 16 },
  barBg: { height: 14, borderRadius: 7, backgroundColor: '#2c3a47', overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7 },
});
