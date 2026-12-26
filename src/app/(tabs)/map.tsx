import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  Pressable,
  type PressableStateCallbackType,
} from "react-native";

import {
  Map as MapLibreMap,
  Camera,
  GeoJSONSource,
  Layer,
} from "@maplibre/maplibre-react-native";

import type { MapRef, CameraRef } from "@maplibre/maplibre-react-native";

import { useRange } from "@/state/queries";
import * as Location from "expo-location";
import type { LocationSubscription, LocationObject } from "expo-location";

import { colors, radius, space, type, effects } from "@/ui/theme";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { TabHeader, TabNavbar } from "@/ui/TabNavigation";

type GPSStatus = "searching" | "active" | "denied" | "error";
type MapStyleMode = "dark" | "liberty";

const MAP_STYLES: Record<MapStyleMode, string> = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  liberty: "https://tiles.openfreemap.org/styles/liberty",
};

const INITIAL_CENTER: [number, number] = [0, 0];

function createCircleCoordinates(
  longitude: number,
  latitude: number,
  radiusMeters: number,
  points = 64,
): number[][] {
  const coordinates: number[][] = [];
  const earthRadius = 6371000;

  const angularDistance = radiusMeters / earthRadius;
  const lat1 = (latitude * Math.PI) / 180;
  const lon1 = (longitude * Math.PI) / 180;

  for (let i = 0; i <= points; i++) {
    const bearing = (2 * Math.PI * i) / points;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(angularDistance) +
        Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing),
    );

    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
        Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2),
      );

    coordinates.push([(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }

  return coordinates;
}

export default function MapScreen() {
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);

  const subscriptionRef = useRef<LocationSubscription | null>(null);

  const [followUser, setFollowUser] = useState(true);
  const followUserRef = useRef(true);

  const headingUpRef = useRef(false);
  const lastHeadingRef = useRef<number | null>(null);

  const [mapStyleMode, setMapStyleMode] = useState<MapStyleMode>("dark");

  const [headingUp, setHeadingUp] = useState(false);

  const [location, setLocation] = useState<LocationObject | null>(null);

  const [gpsStatus, setGpsStatus] = useState<GPSStatus>("searching");

  const [hasPermission, setHasPermission] = useState(false);

  const range = useRange();

  const rangeRadius =
    range?.usable != null && Number.isFinite(range.usable) && range.usable > 0
      ? range.usable * 1000
      : null;

  const coordinates = location?.coords;

  const rangeGeoJSON = useMemo(() => {
    if (!coordinates || rangeRadius == null) {
      return {
        type: "FeatureCollection" as const,
        features: [],
      };
    }

    return {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "Polygon" as const,
            coordinates: [
              createCircleCoordinates(
                coordinates.longitude,
                coordinates.latitude,
                rangeRadius,
              ),
            ],
          },
        },
      ],
    };
  }, [coordinates?.latitude, coordinates?.longitude, rangeRadius]);

  const userLocationGeoJSON = useMemo(() => {
    if (!coordinates) {
      return {
        type: "FeatureCollection" as const,
        features: [],
      };
    }

    return {
      type: "FeatureCollection" as const,
      features: [
        {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "Point" as const,
            coordinates: [coordinates.longitude, coordinates.latitude],
          },
        },
      ],
    };
  }, [coordinates?.latitude, coordinates?.longitude]);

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

        cameraRef.current?.easeTo({
          center: [
            currentPosition.coords.longitude,
            currentPosition.coords.latitude,
          ],
          zoom: 16,
          duration: 800,
        });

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
              let heading = 0;

              if (headingUpRef.current) {
                const currentHeading = newLocation.coords.heading;

                if (currentHeading != null && currentHeading >= 0) {
                  lastHeadingRef.current = currentHeading;
                }

                heading = lastHeadingRef.current ?? 0;
              }

              cameraRef.current?.easeTo({
                center: [
                  newLocation.coords.longitude,
                  newLocation.coords.latitude,
                ],
                bearing: heading,
                pitch: headingUpRef.current ? 35 : 0,
                duration: 500,
              });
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
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!location) return;

    setFollowUser(true);
    followUserRef.current = true;

    const heading =
      headingUpRef.current &&
      location.coords.heading != null &&
      location.coords.heading >= 0
        ? location.coords.heading
        : headingUpRef.current
          ? (lastHeadingRef.current ?? 0)
          : 0;

    cameraRef.current?.easeTo({
      center: [location.coords.longitude, location.coords.latitude],
      bearing: heading,
      pitch: headingUpRef.current ? 35 : 0,
      zoom: 16,
      duration: 500,
    });
  };

  const zoomMap = async (direction: 1 | -1) => {
    try {
      const currentZoom = await mapRef.current?.getZoom();

      if (currentZoom == null) return;

      const nextZoom = Math.max(3, Math.min(20, currentZoom + direction));

      cameraRef.current?.zoomTo(nextZoom, {
        duration: 250,
      });

      void Haptics.selectionAsync();
    } catch (error) {
      console.warn("No se pudo ajustar el zoom:", error);
    }
  };

  const toggleOrientation = () => {
    const next = !headingUp;

    setHeadingUp(next);
    headingUpRef.current = next;

    lastHeadingRef.current = null;

    if (location) {
      const currentHeading = location.coords.heading;

      const heading =
        next && currentHeading != null && currentHeading >= 0
          ? currentHeading
          : 0;

      lastHeadingRef.current = heading;

      cameraRef.current?.easeTo({
        center: [location.coords.longitude, location.coords.latitude],
        bearing: heading,
        pitch: next ? 35 : 0,
        duration: 450,
      });
    }

    void Haptics.selectionAsync();
  };

  const toggleMapStyle = () => {
    setMapStyleMode((current) => (current === "dark" ? "liberty" : "dark"));

    void Haptics.selectionAsync();
  };

  const handleRegionWillChange = (event: {
    nativeEvent: {
      userInteraction?: boolean;
    };
  }) => {
    if (event.nativeEvent.userInteraction && followUserRef.current) {
      followUserRef.current = false;
      setFollowUser(false);
    }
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
        <MapLibreMap
          ref={mapRef}
          mapStyle={MAP_STYLES[mapStyleMode]}
          style={StyleSheet.absoluteFill}
          androidView="texture"
          attribution
          logo={false}
          compass={false}
          scaleBar={false}
          onRegionWillChange={handleRegionWillChange}
          onDidFailLoadingMap={() => {
            console.warn("No se pudo cargar el mapa de OpenFreeMap.");
          }}>
          <Camera
            ref={cameraRef}
            initialViewState={{
              center: INITIAL_CENTER,
              zoom: 2,
              bearing: 0,
              pitch: 0,
            }}
          />

          {/* Radio de autonomía */}
          {rangeRadius != null && location && (
            <GeoJSONSource id="range-source" data={rangeGeoJSON}>
              <Layer
                id="range-fill"
                type="fill"
                paint={{
                  "fill-color": "#43AF56",
                  "fill-opacity": 0.12,
                }}
              />

              <Layer
                id="range-outline"
                type="line"
                paint={{
                  "line-color": "#43AF56",
                  "line-opacity": 0.75,
                  "line-width": 2,
                }}
              />
            </GeoJSONSource>
          )}

          {/* Ubicación GPS del usuario */}
          {hasPermission && location && (
            <GeoJSONSource id="user-location-source" data={userLocationGeoJSON}>
              <Layer
                id="user-location-halo"
                type="circle"
                paint={{
                  "circle-radius": 12,
                  "circle-color": "#43AF56",
                  "circle-opacity": 0.2,
                }}
              />

              <Layer
                id="user-location-dot"
                type="circle"
                paint={{
                  "circle-radius": 6,
                  "circle-color": "#43AF56",
                  "circle-stroke-color": "#FFFFFF",
                  "circle-stroke-width": 2,
                }}
              />
            </GeoJSONSource>
          )}
        </MapLibreMap>

        {/* Controles de zoom */}
        <View style={s.zoomControls}>
          <Pressable style={s.controlButton} onPress={() => void zoomMap(1)}>
            <Text style={s.controlSymbol}>+</Text>
          </Pressable>

          <View style={s.controlDivider} />

          <Pressable style={s.controlButton} onPress={() => void zoomMap(-1)}>
            <Text style={s.controlSymbol}>−</Text>
          </Pressable>
        </View>

        {/* Estilo del mapa y orientación */}
        <View style={s.navigationControls}>
          <Pressable style={s.controlButton} onPress={toggleMapStyle}>
            <Text style={s.controlLabel}>
              {mapStyleMode === "dark" ? "MAP" : "DARK"}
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
              accessibilityState={{
                selected: followUser,
              }}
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
