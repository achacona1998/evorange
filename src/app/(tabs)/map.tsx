import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  Pressable,
  type PressableStateCallbackType,
} from "react-native";
import MapView, { Circle } from "react-native-maps";
import { useRange } from "@/state/queries";
import * as Location from "expo-location";
import type { LocationSubscription, LocationObject } from "expo-location";
import { colors, radius, space, type, effects } from "@/ui/theme";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { TabHeader, TabNavbar } from "@/ui/TabNavigation";

type GPSStatus = "searching" | "active" | "denied" | "error";

const mapStyle = [
  { elementType: "geometry", stylers: [{ color: "#0E2A46" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#A7B6C2" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0E2A46" }] },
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
  const mapRef = useRef<MapView>(null);
  const subscriptionRef = useRef<LocationSubscription | null>(null);
  const hasCenteredRef = useRef(false);
  const [followUser, setFollowUser] = useState(true);
  const followUserRef = useRef(true);
  const headingUpRef = useRef(false);
  const lastHeadingRef = useRef<number | null>(null);
  const [mapType, setMapType] = useState<"standard" | "satellite">("standard");
  const [headingUp, setHeadingUp] = useState(false);

  const [location, setLocation] = useState<LocationObject | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GPSStatus>("searching");
  const [hasPermission, setHasPermission] = useState(false);
  const range = useRange();

  const rangeRadius =
    range?.usable != null && Number.isFinite(range.usable) && range.usable > 0
      ? range.usable * 1000
      : null;

  useEffect(() => {
    let mounted = true;

    const startLocationTracking = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();

        if (!mounted) return;

        if (permission.status !== "granted") {
          setGpsStatus("denied");
          return;
        }

        setHasPermission(true);

        const currentPosition = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
        });

        if (!mounted) return;

        setLocation(currentPosition);
        setGpsStatus("active");

        const initialRegion = {
          latitude: currentPosition.coords.latitude,
          longitude: currentPosition.coords.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        };

        mapRef.current?.animateToRegion(initialRegion, 800);
        hasCenteredRef.current = true;

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: 2,
          },
          (newLocation) => {
            if (!mounted) return;

            setLocation(newLocation);
            setGpsStatus("active");

            if (followUserRef.current) {
              const heading = headingUpRef.current
                ? newLocation.coords.heading != null &&
                  newLocation.coords.heading >= 0
                  ? newLocation.coords.heading
                  : (lastHeadingRef.current ?? 0)
                : 0;

              if (
                headingUpRef.current &&
                newLocation.coords.heading != null &&
                newLocation.coords.heading >= 0
              ) {
                lastHeadingRef.current = heading;
              }

              mapRef.current?.animateCamera(
                {
                  center: {
                    latitude: newLocation.coords.latitude,
                    longitude: newLocation.coords.longitude,
                  },
                  heading,
                  pitch: headingUpRef.current ? 35 : 0,
                },
                { duration: 500 },
              );
            }
          },
        );

        if (mounted) {
          subscriptionRef.current = subscription;
        } else {
          subscription.remove();
        }
      } catch (error) {
        if (mounted) {
          console.warn("Error al obtener ubicación:", error);
          setGpsStatus("error");
        }
      }
    };

    void startLocationTracking();

    return () => {
      mounted = false;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, []);

  const centerOnUser = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!location) return;

    setFollowUser(true);
    followUserRef.current = true;

    const heading =
      headingUpRef.current &&
      location.coords.heading != null &&
      location.coords.heading >= 0
        ? location.coords.heading
        : 0;

    mapRef.current?.animateCamera(
      {
        center: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
        heading,
        pitch: headingUpRef.current ? 35 : 0,
        zoom: 16,
      },
      { duration: 500 },
    );
  };

  const zoomMap = async (direction: 1 | -1) => {
    try {
      const camera = await mapRef.current?.getCamera();

      if (!camera) return;

      mapRef.current?.animateCamera(
        { zoom: Math.max(3, Math.min(20, (camera.zoom ?? 15) + direction)) },
        { duration: 250 },
      );

      Haptics.selectionAsync();
    } catch (error) {
      console.warn("No se pudo ajustar el zoom:", error);
    }
  };

  const toggleOrientation = () => {
    const next = !headingUp;

    setHeadingUp(next);
    headingUpRef.current = next;

    lastHeadingRef.current = null;

    if (!location) return;

    const heading =
      next && location.coords.heading != null && location.coords.heading >= 0
        ? location.coords.heading
        : 0;

    lastHeadingRef.current = heading;

    mapRef.current?.animateCamera(
      {
        center: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
        heading,
        pitch: next ? 35 : 0,
      },
      { duration: 450 },
    );

    Haptics.selectionAsync();
  };

  const toggleMapType = () => {
    setMapType((current) =>
      current === "standard" ? "satellite" : "standard",
    );

    Haptics.selectionAsync();
  };

  const speed =
    location?.coords.speed != null && location.coords.speed >= 0
      ? (location.coords.speed * 3.6).toFixed(1)
      : "--.-";

  const gpsCaption = {
    searching: "BUSCANDO GPS",
    active: "VELOCIDAD ACTUAL",
    denied: "PERMISO DE UBICACIÓN",
    error: "GPS NO DISPONIBLE",
  }[gpsStatus];

  return (
    <View style={s.screen}>
      <View style={s.headerSection}>
        <TabHeader title="MAPA" />
      </View>

      <TabNavbar />

      <View style={s.mapContainer}>
        <MapView
          ref={mapRef}
          mapType={mapType}
          style={StyleSheet.absoluteFill}
          customMapStyle={mapStyle}
          showsUserLocation={hasPermission}
          showsMyLocationButton={false}
          onPanDrag={() => {
            if (followUserRef.current) {
              followUserRef.current = false;
              setFollowUser(false);
            }
          }}
          loadingEnabled>
          {location && rangeRadius != null && (
            <Circle
              center={{
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
              }}
              radius={rangeRadius}
              fillColor="rgba(67, 175, 86, 0.12)"
              strokeColor="rgba(67, 175, 86, 0.75)"
              strokeWidth={2}
            />
          )}
        </MapView>

        {/* Controles de zoom */}
        <View style={s.zoomControls}>
          <Pressable style={s.controlButton} onPress={() => zoomMap(1)}>
            <Text style={s.controlSymbol}>+</Text>
          </Pressable>

          <View style={s.controlDivider} />

          <Pressable style={s.controlButton} onPress={() => zoomMap(-1)}>
            <Text style={s.controlSymbol}>−</Text>
          </Pressable>
        </View>

        {/* Controles de navegación */}
        <View style={s.navigationControls}>
          <Pressable style={s.controlButton} onPress={toggleMapType}>
            <Text style={s.controlLabel}>
              {mapType === "standard" ? "SAT" : "MAP"}
            </Text>
          </Pressable>

          <Pressable
            style={[s.controlButton, headingUp && s.controlButtonActive]}
            onPress={toggleOrientation}>
            <Text style={s.controlSymbol}>➤</Text>
          </Pressable>
        </View>

        {/* Velocidad GPS */}
        <View style={s.topWidgets}>
          <View style={s.speedWidget}>
            <Text style={s.speedCaption}>{gpsCaption}</Text>

            <View style={s.speedValueRow}>
              <Text style={s.speedValue}>{speed}</Text>
              <Text style={s.speedUnit}>KM/H</Text>
            </View>

            {location?.coords.accuracy != null && (
              <Text style={s.gpsAccuracy}>
                PRECISIÓN ±{Math.round(location.coords.accuracy)} M
              </Text>
            )}
          </View>
        </View>

        {/* Autonomía estimada */}
        <View style={s.rangeWidget}>
          <Text style={s.rangeCaption}>AUTONOMÍA ÚTIL</Text>

          <View style={s.rangeValueRow}>
            <Text style={s.rangeValue}>
              {range?.usable != null && Number.isFinite(range.usable)
                ? range.usable.toFixed(1)
                : "--.-"}
            </Text>
            <Text style={s.rangeUnit}>KM</Text>
          </View>

          <View style={s.rangeStatusRow}>
            <View
              style={[
                s.rangeStatusDot,
                rangeRadius == null && s.rangeStatusDotInactive,
              ]}
            />
            <Text style={s.rangeStatus}>
              {rangeRadius != null ? "RADIO ESTIMADO" : "SIN DATOS DISPONIBLES"}
            </Text>
          </View>
        </View>

        {/* Centrar ubicación */}
        <View style={s.bottomWidgets}>
          <Pressable
            onPress={centerOnUser}
            style={({ pressed }: PressableStateCallbackType) => [
              s.actionBtn,
              { opacity: pressed ? 0.7 : 1 },
              pressed && s.actionBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Centrar en mi ubicación">
            <SymbolView
              name={{
                ios: "location.fill",
                android: "my_location",
                web: "my_location",
              }}
              tintColor={followUser ? colors.accent : colors.muted}
              size={23}
              accessibilityState={{ selected: followUser }}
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

  gpsAccuracy: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginTop: 5,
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

  zoomControls: {
    position: "absolute",
    right: space.md,
    top: space.md,
    overflow: "hidden",
    borderRadius: radius.md,
    backgroundColor: "rgba(14, 42, 70, 0.94)",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },

  navigationControls: {
    position: "absolute",
    left: space.md,
    bottom: space.md,
    flexDirection: "row",
    gap: space.sm,
  },

  controlButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(14, 42, 70, 0.94)",
  },

  controlButtonActive: {
    backgroundColor: colors.accent,
  },

  controlSymbol: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "600",
  },

  controlLabel: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },

  controlDivider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
  },
  rangeWidget: {
    position: "absolute",
    top: 105,
    left: space.md,
    minWidth: 145,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: "rgba(16, 40, 60, 0.96)",
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },

  rangeCaption: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
  },

  rangeValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginTop: 3,
  },

  rangeValue: {
    color: colors.accent,
    fontSize: 27,
    fontWeight: "800",
    fontFamily: type.lcd,
    ...effects.digitalGlow,
  },

  rangeUnit: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "800",
  },

  rangeStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },

  rangeStatusDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },

  rangeStatusDotInactive: {
    backgroundColor: colors.disabled,
  },

  rangeStatus: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
});
