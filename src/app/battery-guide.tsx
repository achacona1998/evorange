import React from "react";
import { ScrollView, Text, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Muted, s } from "@/ui/components";

const steps = [
  "Abre Ajustes del teléfono > Aplicaciones > EvoRange > Batería.",
  "Elige «Sin restricciones» (o «No optimizar»).",
  "Si tu teléfono tiene «Inicio automático» o «Apps protegidas», activa EvoRange.",
  "No cierres EvoRange deslizándola en las apps recientes mientras ruedas.",
  "Mantén visible la notificación «Registrando tu viaje»: indica que el seguimiento está activo.",
];

export default function BatteryGuide() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{
        gap: 12,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <Card>
        <Text style={s.text}>Evita que el sistema detenga el conteo</Text>
        <Muted>
          Algunos fabricantes cierran las apps en segundo plano para ahorrar
          energía. Los nombres de los menús cambian según la marca y la versión
          de Android.
        </Muted>
      </Card>
      {steps.map((t, i) => (
        <Card key={i}>
          <Text style={s.text}>
            {i + 1}. {t}
          </Text>
        </Card>
      ))}
      <Btn
        label="Abrir ajustes de la app"
        onPress={() => Linking.openSettings()}
      />
    </ScrollView>
  );
}
