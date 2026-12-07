import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, glass, neu, radius, space } from "./theme";

type Snack = { message: string; actionLabel?: string; onAction?: () => void };
type Ctx = { show: (s: Snack) => void };
const SnackbarContext = createContext<Ctx>({ show: () => {} });
export const useSnackbar = () => useContext(SnackbarContext);

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [snack, setSnack] = useState<Snack | null>(null);
  const [y] = useState(() => new Animated.Value(80));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(y, {
      toValue: 80,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setSnack(null));
  }, [y]);

  const show = useCallback(
    (next: Snack) => {
      if (timer.current) clearTimeout(timer.current);
      setSnack(next);
      y.setValue(80);
      Animated.timing(y, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
      timer.current = setTimeout(hide, 5000);
    },
    [y, hide],
  );

  return (
    <SnackbarContext.Provider value={{ show }}>
      {children}
      {snack && (
        <Animated.View
          style={[
            s.wrap,
            {
              bottom: insets.bottom + space.md,
              transform: [{ translateY: y }],
            },
          ]}>
          <Text style={s.msg} numberOfLines={2}>
            {snack.message}
          </Text>
          {snack.actionLabel && (
            <Pressable
              onPress={() => {
                snack.onAction?.();
                hide();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={snack.actionLabel}
              style={({ pressed }) => [
                s.action,
                { boxShadow: pressed ? neu.inSm : neu.outSm },
              ]}>
              {({ pressed }) => (
                <LinearGradient
                  colors={[glass.neutral.tintFrom, glass.neutral.tintTo]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.actionInner}>
                  {/* Línea de luz superior del vidrio. */}
                  <View pointerEvents="none" style={s.actionHighlight} />
                  <Text style={s.actionText}>{snack.actionLabel}</Text>
                  {pressed ? (
                    <View pointerEvents="none" style={s.actionInset} />
                  ) : null}
                </LinearGradient>
              )}
            </Pressable>
          )}
        </Animated.View>
      )}
    </SnackbarContext.Provider>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: space.md,
    right: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
  msg: { color: colors.text, flex: 1, fontSize: 14 },
  action: {
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: glass.neutral.border,
    overflow: "hidden",
    boxShadow: neu.outSm,
  },
  actionInner: {
    paddingHorizontal: space.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    alignItems: "center",
  },
  actionHighlight: {
    position: "absolute",
    top: 1,
    left: space.xs,
    right: space.xs,
    height: 1,
    backgroundColor: colors.glassHighlight,
  },
  actionInset: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.sm,
    boxShadow: neu.inSm,
  },
  actionText: { color: colors.accent2, fontWeight: "700", fontSize: 14 },
});
