import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Muted, s } from '@/ui/components';
import { editTripDistance, deleteTrip, getTrip } from '@/data/repositories/chargeRepo';
import { useRefresh } from '@/state/queries';

export default function TripEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tid = Number(id);
  const refresh = useRefresh();
  const [km, setKm] = useState('');
  useEffect(() => { getTrip(tid).then(t => t && setKm(t.distanceKm.toFixed(2))); }, [tid]);

  const save = async () => {
    const v = Number(km.replace(',', '.'));
    if (!isFinite(v) || v < 0) return Alert.alert('Valor inválido');
    await editTripDistance(tid, v); refresh(); router.back();
  };
  const del = () => Alert.alert('Borrar viaje', 'Se restarán sus km de la carga. ¿Continuar?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar', style: 'destructive', onPress: async () => { await deleteTrip(tid); refresh(); router.back(); } },
  ]);
  return (
    <View style={s.screen}>
      <Card>
        <Text style={s.text}>Distancia del viaje (km)</Text>
        <TextInput value={km} onChangeText={setKm} keyboardType="decimal-pad"
          style={{ color: '#fff', fontSize: 22, borderBottomWidth: 1, borderColor: '#456' }} />
        <Muted>Al guardar, el total de km de la carga se ajusta con la diferencia.</Muted>
      </Card>
      <Btn label="Guardar" onPress={save} />
      <Btn label="Borrar viaje" kind="danger" onPress={del} />
    </View>
  );
}
