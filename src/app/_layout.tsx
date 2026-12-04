import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from '@/data/db/client';
import migrations from '../../drizzle/migrations';
import { setupChannel } from '@/platform/notifications';

const qc = new QueryClient();

export default function Root() {
  const { success, error } = useMigrations(db, migrations);
  // CORRECCION: se crea el canal de notificaciones de Android al arrancar.
  useEffect(() => { setupChannel(); }, []);
  if (error) return <Text>Error de base de datos: {error.message}</Text>;
  if (!success) return null;
  return (
    <QueryClientProvider client={qc}>
      <Stack screenOptions={{ headerStyle: { backgroundColor: '#0f1720' }, headerTintColor: '#fff' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="trip" options={{ title: 'Viaje activo' }} />
        <Stack.Screen name="trip-edit" options={{ title: 'Editar viaje' }} />
        <Stack.Screen name="calibrate" options={{ title: 'Calibrar' }} />
        <Stack.Screen name="maintenance" options={{ title: 'Mantenimiento' }} />
        <Stack.Screen name="permissions" options={{ title: 'Permisos' }} />
        <Stack.Screen name="battery-guide" options={{ title: 'Ahorro de batería' }} />
        <Stack.Screen name="debug" options={{ title: 'Diagnóstico' }} />
      </Stack>
    </QueryClientProvider>
  );
}
