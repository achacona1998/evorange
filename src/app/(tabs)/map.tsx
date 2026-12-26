import * as React from "react";
import {
  View,
  StyleSheet,
  Text,
  Pressable,
  type PressableStateCallbackType,
} from "react-native";
import MapView from "react-native-maps";
import { colors, radius, space, type, effects } from "@/ui/theme";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { TabHeader, TabNavbar } from "@/ui/TabNavigation";

const mapStyle = [
  {
    elementType: "geometry",
    stylers: [{ color: "#0E2A46" }],
  },
  {
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#A7B6C2" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#0E2A46" }],
  },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#36516A" }],
  },
  {
    featureType: "administrative.country",
    elementType: "labels.text.fill",
    stylers: [{ color: "#B5C1CA" }],
  },
  {
    featureType: "administrative.land_parcel",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#D1DAE0" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#A0B1BE" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#153C37" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#83A99A" }],
  },
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{ color: "#24405B" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#B0BEC8" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#2B4B67" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#42617A" }],
  },
  {
    featureType: "road.highway.controlled_access",
    elementType: "geometry",
    stylers: [{ color: "#52718A" }],
  },
  {
    featureType: "road.local",
    elementType: "labels.text.fill",
    stylers: [{ color: "#91A4B3" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{ color: "#A0B1BE" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#071827" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#668397" }],
  },
];

export default function MapScreen() {
  return (
    <View style={s.screen}>
      <View style={s.headerSection}>
        <TabHeader title="MAPA" />
      </View>

      <TabNavbar />

      {/* Área del mapa */}
      <View style={s.mapContainer}>
        <MapView
          style={StyleSheet.absoluteFill}
          customMapStyle={mapStyle}
          initialRegion={{
            latitude: 23.1136,
            longitude: -82.3666,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          }}
        />

        {/* Velocidad */}
        <View style={s.topWidgets}>
          <View style={s.speedWidget}>
            <Text style={s.speedCaption}>VELOCIDAD ACTUAL</Text>

            <View style={s.speedValueRow}>
              <Text style={s.speedValue}>0.0</Text>
              <Text style={s.speedUnit}>KM/H</Text>
            </View>
          </View>
        </View>

        {/* Controles del mapa */}
        <View style={s.bottomWidgets}>
          <Pressable
            onPress={() =>
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            }
            style={({ pressed }: PressableStateCallbackType) => [
              s.actionBtn,
              { opacity: pressed ? 0.7 : 1 },
              pressed && s.actionBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ubicación actual">
            <SymbolView
              name={{
                ios: "location.fill",
                android: "my_location",
                web: "my_location",
              }}
              tintColor={colors.accent}
              size={23}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: space.md + space.sm,
  },

  headerSection: {
    marginBottom: space.xl + space.md + 5,
  },

  mapContainer: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },

  topWidgets: {
    position: "absolute",
    top: space.md,
    left: space.md,
    right: space.md,
    alignItems: "center",
  },

  speedWidget: {
    minWidth: 150,
    backgroundColor: "#10283C",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: "center",
  },

  speedCaption: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 5,
  },

  speedValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 7,
  },

  speedValue: {
    color: colors.accent,
    fontSize: 29,
    fontWeight: "800",
    fontFamily: type.lcd,
    ...effects.digitalGlow,
  },

  speedUnit: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },

  bottomWidgets: {
    position: "absolute",
    right: space.md,
    bottom: space.lg,
  },

  actionBtn: {
    width: 49,
    height: 49,
    borderRadius: radius.pill,
    backgroundColor: "#10283C",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 7,
    elevation: 6,
  },

  actionBtnPressed: {
    backgroundColor: "#1A3B50",
    borderColor: colors.accent,
  },
});
