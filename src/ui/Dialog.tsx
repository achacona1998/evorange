import React, { createContext, useCallback, useContext, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { Btn } from "./components";
import { colors, radius, space, type } from "./theme";

/**
 * Diálogos nativos de la app en lugar de `Alert.alert` del sistema: comparten
 * colores, tipografía y botones neumórficos con el resto de la interfaz.
 */
export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Marca el botón de confirmación como destructivo (rojo). */
  danger?: boolean;
  onConfirm?: () => void;
};

type Ctx = {
  /** Aviso de un solo botón (sustituye a `Alert.alert(title, message)`). */
  alert: (title: string, message?: string) => void;
  /** Pregunta con dos botones; `onConfirm` se ejecuta al aceptar. */
  confirm: (o: ConfirmOptions) => void;
};

const DialogContext = createContext<Ctx>({
  alert: () => {},
  confirm: () => {},
});
export const useDialog = () => useContext(DialogContext);

type State = ConfirmOptions & { showCancel: boolean };

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);

  const alert = useCallback((title: string, message?: string) => {
    setState({ title, message, showCancel: false });
  }, []);

  const confirm = useCallback((o: ConfirmOptions) => {
    setState({ ...o, showCancel: true });
  }, []);

  const close = useCallback(() => setState(null), []);

  const accept = useCallback(() => {
    // Se cierra primero y luego se ejecuta la acción (puede abrir otro
    // diálogo, como la doble confirmación de "Restablecer app"). La acción
    // se ejecuta FUERA del updater de estado: los updaters deben ser puros.
    const cur = state;
    setState(null);
    cur?.onConfirm?.();
  }, [state]);

  return (
    <DialogContext.Provider value={{ alert, confirm }}>
      {children}
      <Modal
        visible={state != null}
        transparent
        animationType="fade"
        onRequestClose={close}>
        {state ? (
          <View style={s.backdrop}>
            <View style={s.card}>
              <Text style={s.title}>{state.title}</Text>
              {state.message ? (
                <ScrollView
                  style={s.body}
                  contentContainerStyle={s.bodyContent}
                  showsVerticalScrollIndicator={false}>
                  <Text style={s.message}>{state.message}</Text>
                </ScrollView>
              ) : null}
              <View style={s.actions}>
                {state.showCancel ? (
                  <Btn
                    label={state.cancelLabel ?? "Cancelar"}
                    kind="ghost"
                    onPress={close}
                  />
                ) : null}
                <Btn
                  label={
                    state.confirmLabel ??
                    (state.showCancel ? "Aceptar" : "Entendido")
                  }
                  kind={state.danger ? "danger" : "primary"}
                  onPress={accept}
                />
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
    </DialogContext.Provider>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(4,8,14,0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: space.lg,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  title: {
    color: colors.text,
    fontSize: type.body,
    fontWeight: "700",
  },
  body: { maxHeight: 320 },
  bodyContent: { paddingBottom: space.xs },
  message: {
    color: colors.muted,
    fontSize: type.small,
    lineHeight: 20,
  },
  actions: { gap: space.sm },
});
