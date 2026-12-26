import React, { useEffect, useRef, useState } from "react";
import { View, Text } from "react-native";
import {
  Stack,
  ThemeProvider,
  DarkTheme,
  router,
  type Theme,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { db } from "@/data/db/client";
import migrations from "../../drizzle/migrations";
import { setupChannel } from "@/platform/notifications";
import { resumeIfNeeded } from "@/platform/tracking/service";
import { getSettings } from "@/data/repositories/settingsRepo";
import { GradientBackground } from "@/ui/Background";
import { SnackbarProvider } from "@/ui/Snackbar";
import { DialogProvider } from "@/ui/Dialog";
import { colors } from "@/ui/theme";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";

// Mantener la splash screen visible mientras se cargan las fuentes
SplashScreen.preventAutoHideAsync();

const qc = new QueryClient();

// Tema oscuro para la navegación: por defecto expo-router usa el tema claro, que
// dejaba las pantallas con fondo casi blanco y el texto claro ilegible. Con el
// fondo transparente también se deja ver el gradiente de la app.
const navTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "transparent",
    card: colors.bg,
    text: colors.text,
    border: colors.glassBorder,
    primary: colors.accent,
  },
};

export default function Root() {
  const [fontsLoaded, fontError] = useFonts({
    "DSEG7-Classic": require("../../assets/fonts/DSEG7Classic-Bold.ttf"),
  });

  const { success, error } = useMigrations(db, migrations);
  // `null` = todavía no se sabe si el onboarding está hecho.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const gated = useRef(false);
  // CORRECCION: se crea el canal de notificaciones de Android al arrancar.
  useEffect(() => {
    setupChannel();
  }, []);
  // Reanuda el registro si había un viaje en curso, o activa la vigilancia si el
  // auto-viaje está habilitado (sin pedir permisos: solo si ya se concedieron).
  useEffect(() => {
    if (!success) return;
    resumeIfNeeded().catch(() => {});
    getSettings()
      .then((s) => setOnboarded(s.onboarded))
      .catch(() => setOnboarded(true));
  }, [success]);
  // Gate del onboarding: se redirige una sola vez, cuando ya se conoce el ajuste.
  useEffect(() => {
    if (success && (fontsLoaded || fontError)) {
      SplashScreen.hideAsync();
    }
  }, [success, fontsLoaded, fontError]);

  // Gate del onboarding: se redirige una sola vez, cuando ya se conoce el ajuste.
  useEffect(() => {
    if (onboarded === false && !gated.current) {
      gated.current = true;
      router.replace("/onboarding");
    }
  }, [onboarded]);

  if (error) return <Text>Error de base de datos: {error.message}</Text>;
  if (!success || (!fontsLoaded && !fontError)) return null;

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar style="light" />
        <ThemeProvider value={navTheme}>
          <QueryClientProvider client={qc}>
            <SnackbarProvider>
              <DialogProvider>
                {/* El fondo vive dentro del QueryClientProvider para poder
                    reaccionar al estado de autonomía (velo cálido al bajar). */}
                <GradientBackground />
                <Stack
                  screenOptions={{
                    headerStyle: { backgroundColor: "transparent" },
                    headerShadowVisible: false,
                    headerTintColor: "#fff",
                    // Opaco en las pantallas apiladas: si el card es transparente,
                    // durante el deslizamiento se ve la pantalla anterior a través
                    // de la entrante (el efecto "cortado"). El fondo plano es casi
                    // idéntico al gradiente, así que no cambia el diseño.
                    contentStyle: { backgroundColor: colors.bg },
                  }}>
                  <Stack.Screen
                    name="(tabs)"
                    options={{
                      headerShown: false,
                      // Las pestañas sí dejan ver el gradiente de la app.
                      contentStyle: { backgroundColor: "transparent" },
                    }}
                  />
                  <Stack.Screen
                    name="onboarding"
                    options={{
                      headerShown: false,
                      // Deja ver el gradiente de la app durante la configuración.
                      contentStyle: { backgroundColor: "transparent" },
                    }}
                  />
                  <Stack.Screen
                    name="trip"
                    options={{ title: "Viaje activo" }}
                  />
                  <Stack.Screen
                    name="trip-edit"
                    options={{ title: "Editar viaje" }}
                  />
                  <Stack.Screen
                    name="calibrate"
                    options={{
                      title: "Calibrar",
                      contentStyle: { backgroundColor: "transparent" },
                      animation: "slide_from_right",
                      animationDuration: 280,
                    }}
                  />
                  <Stack.Screen
                    name="bms"
                    options={{ title: "Batería (BMS)" }}
                  />
                  <Stack.Screen
                    name="maintenance"
                    options={{
                      title: "Mantenimiento",
                      contentStyle: { backgroundColor: "transparent" },
                      animation: "slide_from_right",
                      animationDuration: 280,
                    }}
                  />
                  <Stack.Screen
                    name="permissions"
                    options={{ title: "Permisos" }}
                  />
                  <Stack.Screen
                    name="battery-guide"
                    options={{ title: "Ahorro de batería" }}
                  />
                  <Stack.Screen
                    name="debug"
                    options={{ title: "Diagnóstico" }}
                  />
                </Stack>
              </DialogProvider>
            </SnackbarProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </View>
    </SafeAreaProvider>
  );
}
