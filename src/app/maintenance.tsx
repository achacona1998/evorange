import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Btn, Card, Muted, s } from '@/ui/components';
import { addMaintenance, listMaintenance, markDone, totalKm, deleteMaintenance } from '@/data/repositories/maintenanceRepo';

export default function Maintenance() {
  const q = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ['maint'], queryFn: listMaintenance });
  const { data: odo = 0 } = useQuery({ queryKey: ['odo'], queryFn: totalKm });
  const [name, setName] = useState(''); const [km, setKm] = useState('500');
  const reload = () => q.invalidateQueries();
  const inp = { color: '#fff', fontSize: 16, borderBottomWidth: 1, borderColor: '#456' };

  return (
    <View style={s.screen}>
      <Muted>Odómetro total registrado: {odo.toFixed(1)} km</Muted>
      <FlatList data={items} keyExtractor={i => String(i.id)} renderItem={({ item }) => {
        const due = item.lastDoneKm + item.intervalKm - odo;
        return (
          <Card>
            <Text style={s.text}>{item.name}</Text>
            <Muted>{due <= 0 ? 'Vencido hace ' + Math.abs(due).toFixed(0) + ' km' : 'Faltan ' + due.toFixed(0) + ' km'}</Muted>
            <Btn label="Marcar como hecho" kind="ghost" onPress={async () => { await markDone(item.id); reload(); }} />
            <Btn label="Eliminar" kind="ghost" onPress={() => Alert.alert('Eliminar tarea', item.name, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Eliminar', style: 'destructive', onPress: async () => { await deleteMaintenance(item.id); reload(); } }])} />
          </Card>
        );
      }} />
      <Card>
        <TextInput placeholder="Tarea (ej. presión de llantas)" placeholderTextColor="#789" value={name} onChangeText={setName} style={inp} />
        <TextInput placeholder="Cada cuántos km" placeholderTextColor="#789" keyboardType="numeric" value={km} onChangeText={setKm} style={inp} />
        <Btn label="Agregar" onPress={async () => { if (!name) return; await addMaintenance(name, Number(km) || 500); setName(''); reload(); }} />
      </Card>
    </View>
  );
}
