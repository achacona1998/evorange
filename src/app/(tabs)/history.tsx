import React from 'react';
import { View, Text, SectionList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Card, Muted, s } from '@/ui/components';
import { useCharges, useTrips } from '@/state/queries';

const d = (t: number) => new Date(t).toLocaleString('es');

export default function History() {
  const { data: charges = [] } = useCharges();
  const { data: trips = [] } = useTrips();
  const sections = charges.map(c => ({
    title: 'Carga ' + d(c.startedAt) + ' · ' + c.kmTotal.toFixed(1) + ' km',
    data: trips.filter(t => t.chargeId === c.id),
  }));
  return (
    <View style={s.screen}>
      <SectionList sections={sections} keyExtractor={t => String(t.id)}
        renderSectionHeader={({ section }) => <Text style={[s.text, { marginTop: 12 }]}>{section.title}</Text>}
        renderItem={({ item }) => (
          // CORRECCION: cada viaje abre la pantalla de edición.
          <Pressable onPress={() => router.push({ pathname: '/trip-edit', params: { id: String(item.id) } })}>
            <Card>
              <Text style={s.text}>{item.distanceKm.toFixed(2)} km</Text>
              <Muted>{d(item.startedAt)}{item.edited ? '  (editado)' : ''}</Muted>
            </Card>
          </Pressable>
        )} />
    </View>
  );
}
