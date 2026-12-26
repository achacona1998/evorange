import React, { useCallback, useEffect, useState } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Ionicons } from "@expo/vector-icons";

import { TabHeader } from "@/ui/TabNavigation";
import { colors, space, radius } from "@/ui/theme";
import { permissionStatus } from "@/platform/permissions";

type PermissionState = {
  fg: string;
  bg: string;
  nt: string;
};

const statusLabel = (value: string) =>
  value === "granted"
    ? "Concedido"
    : value === "denied"
      ? "Denegado"
      : value === "undetermined"
        ? "Sin decidir"
        : "No disponible";

function PermissionIndicator({ value }: { value: string }) {
  const granted = value === "granted";
  const denied = value === "denied";

  const color = granted ? colors.accent : denied ? colors.crit : colors.warn;

  return (
    <View style={styles.statusContainer}>
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      <Text style={[styles.statusText, { color }]}>
        {statusLabel(value).toUpperCase()}
      </Text>
    </View>
  );
}

function PermissionCard({
  icon,
  title,
  description,
  value,
  actionLabel,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  value: string;
  actionLabel: string;
  onPress: () => void;
}) {
  const granted = value === "granted";

  return (
    <View style={styles.permissionCard}>
      <View style={styles.permissionTop}>
        <View style={styles.permissionIcon}>
          <Ionicons name={icon} size={21} color={colors.accent} />
        </View>

        <PermissionIndicator value={value} />
      </View>

      <Text style={styles.permissionTitle}>{title}</Text>
      <Text style={styles.permissionDescription}>{description}</Text>

      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.actionButton,
          granted && styles.actionButtonGranted,
          pressed && styles.pressed,
        ]}>
        <Text
          style={[
            styles.actionButtonText,
            granted && styles.actionButtonTextGranted,
          ]}>
          {granted ? "VOLVER A SOLICITAR" : actionLabel}
        </Text>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={granted ? colors.muted : colors.accent}
        />
      </Pressable>
    </View>
  );
}

export default function Permissions() {
  const insets = useSafeAreaInsets();

  const [st, setSt] = useState<PermissionState>({
    fg: "?",
    bg: "?",
    nt: "?",
  });

  const [refreshing, setRefreshing] = useState(false);

  const check = useCallback(async () => {
    try {
      setRefreshing(true);
      const status = await permissionStatus();
      setSt(status);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    permissionStatus().then((status) => {
      if (active) setSt(status);
    });

    return () => {
      active = false;
    };
  }, []);

  const requestForeground = async () => {
    await Location.requestForegroundPermissionsAsync();
    await check();
  };

  const requestBackground = async () => {
    await Location.requestBackgroundPermissionsAsync();
    await check();
  };

  const requestNotifications = async () => {
    await Notifications.requestPermissionsAsync();
    await check();
  };

  const openSettings = async () => {
    await Linking.openSettings();
  };

  const grantedCount = [
    st.fg === "granted",
    st.bg === "granted",
    st.nt === "granted",
  ].filter(Boolean).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <TabHeader title="PERMISOS" />

      <View style={styles.headerSection}>
        <Text style={styles.eyebrow}>SISTEMA Y PRIVACIDAD</Text>
        <Text style={styles.heading}>Control de permisos</Text>
        <Text style={styles.subtitle}>
          Gestiona los accesos necesarios para registrar tus recorridos y
          mantener EvoRange funcionando correctamente.
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryLabel}>ESTADO GENERAL</Text>
            <Text style={styles.summaryValue}>
              {grantedCount}
              <Text style={styles.summaryTotal}> / 3</Text>
            </Text>
          </View>

          <View style={styles.summaryIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={25}
              color={colors.accent}
            />
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(grantedCount / 3) * 100}%` },
            ]}
          />
        </View>

        <Text style={styles.summaryCaption}>
          {grantedCount === 3
            ? "Todos los permisos están concedidos."
            : "Hay permisos pendientes de configuración."}
        </Text>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>ACCESOS DE LA APLICACIÓN</Text>
        <Text style={styles.sectionCounter}>01 — 03</Text>
      </View>

      <PermissionCard
        icon="navigate-outline"
        title="Ubicación en primer plano"
        description="Permite obtener tu posición mientras utilizas EvoRange y calcular los kilómetros recorridos."
        value={st.fg}
        actionLabel="PERMITIR UBICACIÓN"
        onPress={requestForeground}
      />

      <PermissionCard
        icon="location-outline"
        title="Ubicación en segundo plano"
        description="Necesaria para continuar registrando el recorrido cuando apagas la pantalla o cambias de aplicación."
        value={st.bg}
        actionLabel="PERMITIR SEGUNDO PLANO"
        onPress={requestBackground}
      />

      <PermissionCard
        icon="notifications-outline"
        title="Notificaciones"
        description="Permite mostrar avisos y mantener visible la notificación del registro de viaje."
        value={st.nt}
        actionLabel="PERMITIR NOTIFICACIONES"
        onPress={requestNotifications}
      />

      <View style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <Ionicons
            name="lock-closed-outline"
            size={18}
            color={colors.accent}
          />
          <Text style={styles.infoTitle}>PRIVACIDAD DE TUS DATOS</Text>
        </View>

        <Text style={styles.infoText}>
          La ubicación se utiliza para calcular los kilómetros recorridos. Los
          datos se almacenan localmente en tu dispositivo y no se envían a
          ningún servidor.
        </Text>
      </View>

      <Pressable
        onPress={openSettings}
        style={({ pressed }) => [
          styles.systemButton,
          pressed && styles.pressed,
        ]}>
        <View style={styles.systemIcon}>
          <Ionicons name="settings-outline" size={20} color={colors.text} />
        </View>

        <View style={styles.systemContent}>
          <Text style={styles.systemTitle}>Ajustes del sistema</Text>
          <Text style={styles.systemDescription}>
            Gestionar permisos desde Android
          </Text>
        </View>

        <Ionicons name="open-outline" size={18} color={colors.muted} />
      </Pressable>

      <Pressable
        onPress={check}
        style={({ pressed }) => [
          styles.refreshButton,
          pressed && styles.pressed,
        ]}>
        <Ionicons name="refresh-outline" size={16} color={colors.accent} />
        <Text style={styles.refreshText}>
          {refreshing ? "ACTUALIZANDO..." : "ACTUALIZAR ESTADOS"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.md,
  },
  headerSection: {
    marginBottom: space.xl + space.md + 5,
    gap: space.xs,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  heading: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "900",
    marginTop: 3,
  },
  summaryTotal: {
    color: colors.muted,
    fontSize: 19,
    fontWeight: "700",
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceBorder,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },
  summaryCaption: {
    color: colors.muted,
    fontSize: 11,
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: space.sm,
    marginBottom: space.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  sectionCounter: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  permissionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  permissionTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  permissionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  permissionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    marginTop: space.xs,
  },
  permissionDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  actionButton: {
    minHeight: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: space.md,
    marginTop: space.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  actionButtonGranted: {
    backgroundColor: "transparent",
    borderColor: colors.surfaceBorder,
  },
  actionButtonText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  actionButtonTextGranted: {
    color: colors.muted,
  },
  infoCard: {
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.background,
    gap: space.sm,
    marginTop: space.sm,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  infoTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  infoText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  systemButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.md,
    marginTop: space.xs,
  },
  systemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  systemContent: {
    flex: 1,
    gap: 3,
  },
  systemTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  systemDescription: {
    color: colors.muted,
    fontSize: 11,
  },
  refreshButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    marginTop: space.xs,
  },
  refreshText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  pressed: {
    opacity: 0.65,
  },
});
