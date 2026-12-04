import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Muted, s } from '@/ui/components';
import { useCharge, useSettings, useRefresh } from '@/state/queries';
import { saveSetting } from '@/data/repositories/settingsRepo';
import { updateRange } from '@/domain/range';
import { setLevelEnd } from '@/data/repositories/chargeRepo';

export default function Calibrate() {
  const { data: c } = useCharge();
  const { data: set } = useSettings();
  const refresh = useRefresh();
  const [bars, setBars] = useState<number | null>(null);

  const apply = async () => {
    if (bars == null || !c || !set) return;
    const run = async () => {
      const next = updateRange(set.rangeKm, c.kmTotal, 1 - bars / 4);
      await saveSetting('rangeKm', Math.round(next * 10) / 10);
      // CORRECCION: ya no se cierra la carga aquí; solo se guarda el nivel final.
      await setLevelEnd(c.id, bars);
      refresh();
      Alert.alert('Listo', 'Autonomía estimada: ' + next.toFixed(1) + ' km');
      router.back();
    };
    if (c.levelEndBars != null)
      Alert.alert('Ya calibraste esta carga', 'Calibrar otra vez puede distorsionar la estimación. ¿Continuar?', [
        { text: 'Cancelar', style: 'cancel' }, { text: 'Continuar', onPress: run }]);
    else await run();
  };
  return (
    <View style={s.screen}>
      <Card>
        <Text style={s.text}>Km recorridos en esta carga: {c ? c.kmTotal.toFixed(1) : '--'}</Text>
        <Muted>Pulsa el botón de la batería y elige cuántas barras quedan encendidas. Es una referencia gruesa (cada barra, aprox. 25 %).</Muted>
      </Card>
      {[4, 3, 2, 1, 0].map(n => (
        <Btn key={n} kind={bars === n ? 'primary' : 'ghost'} label={n + ' barras'} onPress={() => setBars(n)} />
      ))}
      <Btn label="Aplicar calibración" onPress={apply} />
      <Muted>Con menos del 20 % de batería usada, la muestra se descarta por poco fiable.</Muted>
    </View>
  );
}
