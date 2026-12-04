import React from 'react';
import { View, Text } from 'react-native';
import { Card, Muted, s } from '@/ui/components';
import { colors } from '@/ui/theme';
import { useCharges } from '@/state/queries';

export default function Stats() {
  const { data: charges = [] } = useCharges();
  const closed = charges.filter(c => c.closedAt).slice(0, 10).reverse();
  const max = Math.max(1, ...closed.map(c => c.kmTotal));
  const avg = closed.length ? closed.reduce((a, c) => a + c.kmTotal, 0) / closed.length : 0;
  return (
    <View style={s.screen}>
      <Card>
        <Muted>Promedio de km por carga (últimas {closed.length})</Muted>
        <Text style={s.big}>{avg.toFixed(1)} km</Text>
      </Card>
      <Card>
        <Muted>Km por carga</Muted>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 140, gap: 6 }}>
          {closed.map(c => (
            <View key={c.id} style={{ flex: 1, height: (c.kmTotal / max) * 130 + 4, backgroundColor: colors.accent, borderRadius: 4 }} />
          ))}
        </View>
      </Card>
    </View>
  );
}
