# Plan — Auditoría UX completa (EvoRange)

**Fecha:** 2026-12-06
**Origen:** Revisión de arriba a abajo solicitada por el usuario ("fallos de UX que entorpezcan al usuario").
**Alcance aprobado:** Todo (grupos A–G).
**Regla:** lógica en dominio/datos; la UI solo renderiza. 0 errores de ESLint y TypeCheck; sin `any` en `catch`.

---

## A. Fallos silenciosos (la acción no hace nada y no avisa)

### A1 / A2 — Calibrar sin carga abierta o sin nivel elegido
**Archivo:** `src/app/calibrate.tsx`
- En `apply()`, sustituir los `return` mudos por avisos claros:
  - Si `!c`: `Alert.alert("Sin carga activa", "Inicia un viaje o marca una «Carga completa» antes de calibrar.")`.
  - Si no hay nivel (`useSoc ? !hasSoc : bars == null`): `Alert.alert("Elige un nivel", "Selecciona las barras restantes (o el SOC real) antes de aplicar.")`.
- Cuando `!c`, además mostrar en el sitio de las barras un `Muted` indicando que no hay carga abierta (para que el usuario entienda el estado antes de pulsar).

### A3 — Botón "Diagnóstico" muerto en producción
**Archivo:** `src/app/(tabs)/settings.tsx`
- Envolver el `Btn` "Diagnóstico" en `{__DEV__ ? ( … ) : null}` para que no aparezca en builds de tienda (hoy navega a `debug.tsx`, que redirige a Inicio sin aviso).

### A4 — Guardar Ajustes con valores inválidos (cae a defaults en silencio)
**Archivo:** `src/app/(tabs)/settings.tsx`
- En `save()`, validar antes de escribir:
  - `rangeKm`: `Number` finito y `> 0`; si no, `Alert.alert("Autonomía inválida", "Escribe un número mayor que 0.")` y `return`.
  - `reserve`: aceptar 0–50; si el texto no es numérico, avisar y `return`.
- Evita que un campo vacío guarde 60/15 sin que el usuario lo sepa.

### A5 — Mantenimiento: "Agregar" con nombre vacío
**Archivo:** `src/app/maintenance.tsx`
- Cambiar `if (!name) return;` por `if (!name.trim()) return Alert.alert("Nombre requerido", "Escribe el nombre de la tarea.");`.

---

## B. Acciones destructivas sin red de seguridad

### B6 — "Terminar viaje" sin confirmación
**Archivo:** `src/app/trip.tsx`
- Envolver `stop()` en `Alert.alert("Terminar viaje", "¿Cerrar el viaje en curso? No se puede deshacer.", [Cancelar, Terminar])`. Acción principal del flujo, `danger`, hoy cierra al primer toque.

### B7 — Mantenimiento sin "Deshacer"
**Archivos:** `src/data/repositories/maintenanceRepo.ts`, `src/app/maintenance.tsx`
- Añadir `restoreMaintenance(row)` al repo (insert con `id`, `name`, `intervalKm`, `lastDoneKm`), siguiendo el patrón de `restoreTrip`/`restoreCharge`.
- En `maintenance.tsx`, tras `deleteMaintenance`, usar `useSnackbar().show({ message: "Tarea eliminada", actionLabel: "Deshacer", onAction: … })`.
- **Nota:** para que el borrado y el Snackbar no queden tras el teclado, se aplica también C9 (scroll global) si el formulario está enfocado.

---

## C. Contenido recortado / sin scroll (mismo bug que Inicio)

Convertir la raíz `View` en `ScrollView` con `contentContainerStyle={{ gap: …, paddingBottom: insets.bottom + 16 }}`, siguiendo el patrón ya usado en `index.tsx`/`stats.tsx`.

- **C8 — `src/app/trip.tsx`:** `ScrollView` (hoy el botón "Terminar viaje" puede quedar cortado en pantallas pequeñas).
- **C9 — `src/app/trip-edit.tsx`:** `ScrollView` dentro del `KeyboardAvoidingView` (con teclado abierto "Borrar viaje" puede quedar tapado).
- **C10a — `src/app/calibrate.tsx`:** `ScrollView` (chips + textos pueden recortarse con fuente grande).
- **C10b — `src/app/permissions.tsx`:** `ScrollView` (contenido + 4 botones pueden recortarse).

---

## D. Errores lejos del control que falla / feedback intrusivo

### D11 — BMS: error al final del scroll
**Archivo:** `src/app/bms.tsx`
- Sacar el `Text` rojo de error de la parte inferior y mostrarlo como una **tarjeta de error inline justo debajo de la tarjeta que actúa** (activación/vinculación), de modo que siempre quede visible al fallar. Se limpia al iniciar una nueva acción.
- Mantener el estilo `colors.crit` en un contenedor con borde (`Card`) para que destaque sin depender del scroll.

### D12 — Alertas modales donde el Snackbar basta
**Archivos:** `src/app/(tabs)/settings.tsx`, `src/app/calibrate.tsx`
- `settings.tsx`: cambiar `Alert.alert("Guardado")` por `useSnackbar().show({ message: "Ajustes guardados" })` (no bloquea la UI).
- `calibrate.tsx`: cambiar `Alert.alert("Listo", …)` por `Snackbar` (mensaje "Autonomía estimada: X km") antes de `router.back()`.

---

## E. Gráficos que no comunican (Estadísticas)

**Archivo:** `src/app/(tabs)/stats.tsx`

### E13 — "Km por carga" sin ejes ni contexto
- Si `closed.length === 0`, mostrar `<EmptyState text="Aún no hay cargas cerradas." />` en vez del recuadro de 140 px vacío.
- Añadir una `Muted` de contexto bajo las barras: "Cada barra es una carga (más antigua → más reciente). Máx: X km." para que el gráfico sea interpretable.

### E14 — "Tendencia de autonomía": puntos flotantes
- Reemplazar los puntos posicionados por `marginBottom` por **barras verticales** proporcionales a `rangeResult` normalizado por `tSpan` (consistente con el gráfico de km por carga). Se conserva la leyenda `min – max (n muestras)`.

### E15 — (cubierto por E13: estado vacío de "Km por carga")

---

## F. Claridad de conceptos

### F16 — La "reserva de seguridad" no se explica
**Archivo:** `src/app/(tabs)/settings.tsx`
- Añadir una `Muted` bajo el campo "Reserva de seguridad (%)": "Margen que no cuentas para no quedarte sin batería. Autonomía útil = autonomía × (1 − reserva)."

### F17 — Inicio: 51 vs 60
**Archivo:** `src/app/(tabs)/index.tsx`
- Cambiar el subtítulo del héroe para atar los números explícitamente, p. ej.:
  `Útil {r.usable.toFixed(1)} km · configurado {set.rangeKm} km · reserva {reserve}%`
  de modo que el 51 (restante/utilizable) quede ligado al 60 (configurado) y a la reserva.

---

## G. Menores / pulido

### G18 — Historial: filas editables sin afordancia
**Archivo:** `src/app/(tabs)/history.tsx`
- Añadir un chevron (`SymbolView` con `ios: "chevron.right"`, `android: "chevron_right"`, `colors.muted`) a la derecha de cada fila de viaje (antes/después del botón borrar) para señalar que es táctil.

### G19 — Permisos: estados en inglés
**Archivo:** `src/app/permissions.tsx`
- Mapear el estado crudo a español: `granted → "Concedido"`, `denied → "Denegado"`, `undetermined → "Sin decidir"`, otro → el valor tal cual.

### G20 — Fechas dependientes del locale de Hermes
**Archivos:** `src/ui/format.ts`, `src/app/(tabs)/history.tsx`, `src/app/debug.tsx`
- Añadir `formatDateTime(ts)` y `formatTime(ts)` en `format.ts` que formateen **manualmente** en español (`dd/mm/aaaa hh:mm`) sin depender de `toLocaleString`.
- Usar `formatDateTime` en `history.tsx` y `formatTime` en `debug.tsx`.

### G21 — Ajustes: campos de detección automática confusos
**Archivo:** `src/app/(tabs)/settings.tsx`
- Marcar los campos "Velocidad / Distancia / Minutos" como dependientes del switch: `editable={autoTrip}` y atenuarlos (`opacity: 0.5`) cuando `autoTrip` esté apagado.
- Añadir un `Btn` "Guardar" también al final de la tarjeta de detección automática, para evitar tener que subir a la tarjeta anterior (el aviso actual "se guardan con el botón de arriba" se mantiene).

---

## Verificación (al terminar)
- `npm run typecheck` → 0 errores.
- `npm run lint` → 0 errores / 0 advertencias.
- `npx jest --silent` → todas las suites en verde.
- `npx prettier --write` sobre los archivos tocados.
- Revisión manual del flujo: Inicio → Calibrar (sin carga / sin nivel), Ajustes (guardar inválido, Diagnóstico ausente en prod, campos automáticos), Viaje (confirmación), Mantenimiento (agregar vacío + deshacer), BMS (error inline), Estadísticas (vacío + gráficos), Historial (chevron), Permisos (español + scroll).

## Checklist de ejecución
- [ ] A1/A2 — calibrate.tsx avisos
- [ ] A3 — Diagnóstico solo en `__DEV__`
- [ ] A4 — validación de Ajustes
- [ ] A5 — Mantenimiento nombre requerido
- [ ] B6 — confirmar "Terminar viaje"
- [ ] B7 — deshacer en Mantenimiento (+ `restoreMaintenance`)
- [ ] C8 — ScrollView en trip.tsx
- [ ] C9 — ScrollView en trip-edit.tsx
- [ ] C10 — ScrollView en calibrate.tsx y permissions.tsx
- [ ] D11 — error inline en bms.tsx
- [ ] D12 — Snackbar en settings.tsx y calibrate.tsx
- [ ] E13/E14 — gráficos de Estadísticas
- [ ] F16 — explicar reserva
- [ ] F17 — subtítulo del héroe
- [ ] G18 — chevron en Historial
- [ ] G19 — permisos en español
- [ ] G20 — formato de fecha propio
- [ ] G21 — campos automáticos + Guardar
- [ ] Verificación (typecheck / lint / jest / prettier)
