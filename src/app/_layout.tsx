import React, { useEffect, useRef, useState } from "react";
import { View, Text, Animated, Easing, StyleSheet } from "react-native";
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

// Mantener la splash nativa mientras se cargan las fuentes.
SplashScreen.preventAutoHideAsync();

const qc = new QueryClient();

// Tema oscuro para la navegación.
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

// --------------------------------------------------
// LOADER DE INICIO
// --------------------------------------------------

function StartupLoader() {
  // Valores animados estables sin acceder a refs durante el render.
  const [rotation] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    const rotateAnimation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.65,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    rotateAnimation.start();
    pulseAnimation.start();

    return () => {
      rotateAnimation.stop();
      pulseAnimation.stop();
    };
  }, [rotation, pulse]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={loaderStyles.container}>
      <StatusBar style="light" />

      <View style={loaderStyles.content}>
        <View style={loaderStyles.logoContainer}>
          <Animated.View
            style={[loaderStyles.outerRing, { transform: [{ rotate: spin }] }]}
          />

          <Animated.View
            style={[loaderStyles.innerCircle, { opacity: pulse }]}
          />

          <View style={loaderStyles.centerDot} />
        </View>

        <View style={loaderStyles.brandContainer}>
          <Text style={loaderStyles.brand}>
            Evo<Text style={loaderStyles.brandAccent}>Range</Text>
          </Text>

          <Text style={loaderStyles.subtitle}>SMART RIDING EXPERIENCE</Text>
        </View>

        <View style={loaderStyles.loadingContainer}>
          <View style={loaderStyles.loadingTrack}>
            <Animated.View
              style={[
                loaderStyles.loadingIndicator,
                { opacity: pulse, transform: [{ scaleX: pulse }] },
              ]}
            />
          </View>

          <Text style={loaderStyles.loadingText}>PREPARANDO TU TABLERO</Text>
        </View>
      </View>

      <Text style={loaderStyles.footer}>EVORANGE SYSTEM</Text>
    </View>
  );
}

const loaderStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -30,
  },
  logoContainer: {
    width: 104,
    height: 104,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
  },
  outerRing: {
    position: "absolute",
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: "rgba(67,175,86,0.13)",
    borderTopColor: "#43AF56",
    borderRightColor: "rgba(67,175,86,0.55)",
  },
  innerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(67,175,86,0.10)",
    borderWidth: 1,
    borderColor: "rgba(67,175,86,0.30)",
  },
  centerDot: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#43AF56",
    shadowColor: "#43AF56",
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 5,
  },
  brandContainer: {
    alignItems: "center",
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1.5,
  },
  brandAccent: {
    color: "#43AF56",
  },
  subtitle: {
    color: "rgba(255,255,255,0.42)",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 3,
    marginTop: 9,
  },
  loadingContainer: {
    width: 156,
    alignItems: "center",
    marginTop: 58,
  },
  loadingTrack: {
    width: "100%",
    height: 3,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderRadius: 3,
    overflow: "hidden",
  },
  loadingIndicator: {
    width: "100%",
    height: 3,
    backgroundColor: "#43AF56",
    borderRadius: 3,
  },
  loadingText: {
    color: "rgba(255,255,255,0.42)",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginTop: 14,
  },
  footer: {
    position: "absolute",
    bottom: 38,
    color: "rgba(255,255,255,0.20)",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 2.5,
  },
});

// --------------------------------------------------
// ROOT
// --------------------------------------------------

export default function Root() {
  const [fontsLoaded, fontError] = useFonts({
    "DSEG7-Classic": require("../../assets/fonts/DSEG7Classic-Bold.ttf"),
  });

  const { success, error } = useMigrations(db, migrations);

  // null = todavía no se conoce el estado del onboarding.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  const gated = useRef(false);

  // Crear el canal de notificaciones de Android.
  useEffect(() => {
    setupChannel();
  }, []);

  // Recuperar el estado de la aplicación después de migrar la base de datos.
  useEffect(() => {
    if (!success) return;

    resumeIfNeeded().catch(() => {});

    getSettings()
      .then((settings) => setOnboarded(settings.onboarded))
      .catch(() => setOnboarded(true));
  }, [success]);

  // Ocultar la splash nativa cuando las fuentes estén listas.
  // La pantalla personalizada cubrirá el tiempo restante de inicialización.
  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Redirección al onboarding cuando corresponda.
  useEffect(() => {
    if (onboarded === false && !gated.current) {
      gated.current = true;
      router.replace("/onboarding");
    }
  }, [onboarded]);

  // Mientras se cargan las fuentes, mantener la splash nativa.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  // Error de inicialización de la base de datos.
  if (error) {
    return (
      <View style={loaderStyles.container}>
        <StatusBar style="light" />
        <Text style={{ color: "#FF7777", fontSize: 15, fontWeight: "700" }}>
          Error de base de datos
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.65)",
            fontSize: 12,
            marginTop: 10,
            textAlign: "center",
            paddingHorizontal: 30,
          }}>
          {error.message}
        </Text>
      </View>
    );
  }

  // Mostrar el loader mientras se inicializan los datos.
  if (!success || onboarded === null) {
    return <StartupLoader />;
  }

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar style="light" />

        <ThemeProvider value={navTheme}>
          <QueryClientProvider client={qc}>
            <SnackbarProvider>
              <DialogProvider>
                <GradientBackground />

                <Stack
                  screenOptions={{
                    headerStyle: { backgroundColor: "transparent" },
                    headerShadowVisible: false,
                    headerTintColor: "#fff",
                    contentStyle: { backgroundColor: colors.bg },
                  }}>
                  <Stack.Screen
                    name="(tabs)"
                    options={{
                      headerShown: false,
                      contentStyle: { backgroundColor: "transparent" },
                    }}
                  />

                  <Stack.Screen
                    name="onboarding"
                    options={{
                      headerShown: false,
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
