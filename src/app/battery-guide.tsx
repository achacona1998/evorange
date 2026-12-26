import React from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { TabHeader } from "@/ui/TabNavigation";
import { colors, radius, space } from "@/ui/theme";

const steps = [
  {
    icon: "settings-outline" as const,
    title: "Abre los ajustes de EvoRange",
    description:
      "Entra en Ajustes del teléfono, busca Aplicaciones y selecciona EvoRange.",
    tag: "AJUSTES DEL SISTEMA",
  },
  {
    icon: "battery-charging-outline" as const,
    title: "Configura el uso de batería",
    description:
      "Entra en el apartado Batería y selecciona «Sin restricciones» o «No optimizar», según las opciones de tu dispositivo.",
    tag: "BATERÍA",
  },
  {
    icon: "power-outline" as const,
    title: "Activa el inicio automático",
    description:
      "Si tu teléfono dispone de «Inicio automático» o «Apps protegidas», activa EvoRange para evitar que el sistema limite su ejecución.",
    tag: "INICIO AUTOMÁTICO",
  },
  {
    icon: "phone-portrait-outline" as const,
    title: "No cierres la aplicación",
    description:
      "Mientras conduces, evita cerrar EvoRange deslizando su tarjeta fuera de la pantalla de aplicaciones recientes.",
    tag: "USO DE LA APP",
  },
  {
    icon: "notifications-outline" as const,
    title: "Mantén visible el registro",
    description:
      "Durante un recorrido activo, comprueba que Android mantiene la notificación «Registrando tu viaje». Es una señal de que el seguimiento está activo.",
    tag: "REGISTRO DE VIAJE",
  },
];

export default function BatteryGuide() {
  const insets = useSafeAreaInsets();

  const openSettings = () => Linking.openSettings();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <TabHeader title="GUÍA DE BATERÍA" />

      <View style={styles.headerSection}>
        <Text style={styles.eyebrow}>RENDIMIENTO EN SEGUNDO PLANO</Text>
        <Text style={styles.heading}>Mantén EvoRange activo</Text>
        <Text style={styles.subtitle}>
          Algunos fabricantes limitan las aplicaciones en segundo plano para
          ahorrar energía. Sigue estos pasos para reducir el riesgo de
          interrupciones durante tus recorridos.
        </Text>
      </View>

      <View style={styles.warningCard}>
        <View style={styles.warningIcon}>
          <Ionicons
            name="information-circle-outline"
            size={23}
            color={colors.warn}
          />
        </View>

        <View style={styles.warningContent}>
          <Text style={styles.warningTitle}>IMPORTANTE</Text>
          <Text style={styles.warningText}>
            Los nombres y la ubicación de estos ajustes pueden variar según la
            marca del teléfono y la versión de Android.
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>CONFIGURACIÓN RECOMENDADA</Text>
        <Text style={styles.sectionCounter}>05 PASOS</Text>
      </View>

      <View style={styles.stepsContainer}>
        {steps.map((step, index) => (
          <View key={step.tag} style={styles.stepRow}>
            <View style={styles.timeline}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
              </View>

              {index !== steps.length - 1 && (
                <View style={styles.timelineLine} />
              )}
            </View>

            <View style={styles.stepCard}>
              <View style={styles.stepTop}>
                <View style={styles.stepIcon}>
                  <Ionicons name={step.icon} size={20} color={colors.accent} />
                </View>

                <Text style={styles.stepTag}>{step.tag}</Text>
              </View>

              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.successCard}>
        <View style={styles.successIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={22}
            color={colors.accent}
          />
        </View>

        <Text style={styles.successTitle}>LISTO PARA RODAR</Text>
        <Text style={styles.successText}>
          Una configuración adecuada ayuda a que EvoRange pueda continuar
          registrando tus recorridos incluso cuando la pantalla está apagada.
        </Text>
      </View>

      <Pressable
        onPress={openSettings}
        style={({ pressed }) => [
          styles.settingsButton,
          pressed && styles.pressed,
        ]}>
        <View style={styles.settingsButtonIcon}>
          <Ionicons
            name="settings-outline"
            size={20}
            color={colors.background}
          />
        </View>

        <View style={styles.settingsButtonContent}>
          <Text style={styles.settingsButtonTitle}>
            Abrir ajustes de la app
          </Text>
          <Text style={styles.settingsButtonSubtitle}>
            Ir a la configuración de EvoRange en Android
          </Text>
        </View>

        <Ionicons name="open-outline" size={19} color={colors.background} />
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
    letterSpacing: 1.8,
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
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
  },
  warningIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  warningContent: {
    flex: 1,
    gap: space.xs,
  },
  warningTitle: {
    color: colors.warn,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  warningText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: space.md,
    marginBottom: space.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  sectionCounter: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  stepsContainer: {
    gap: 0,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: space.md,
  },
  timeline: {
    width: 36,
    alignItems: "center",
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  stepNumberText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "900",
  },
  timelineLine: {
    width: 1,
    flex: 1,
    minHeight: 20,
    backgroundColor: colors.surfaceBorder,
  },
  stepCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
    gap: space.sm,
  },
  stepTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTag: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    marginTop: space.xs,
  },
  stepDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  successCard: {
    alignItems: "center",
    padding: space.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    gap: space.sm,
    marginTop: space.xs,
  },
  successIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  successText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
  },
  settingsButton: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    marginTop: space.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
  },
  settingsButtonIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: "rgba(0,0,0,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  settingsButtonContent: {
    flex: 1,
    gap: 3,
  },
  settingsButtonTitle: {
    color: colors.background,
    fontSize: 13,
    fontWeight: "900",
  },
  settingsButtonSubtitle: {
    color: colors.background,
    opacity: 0.75,
    fontSize: 10,
  },
  pressed: {
    opacity: 0.7,
  },
});
