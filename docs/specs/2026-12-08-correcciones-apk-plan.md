# Plan — Correcciones y mejoras detectadas en la APK

- **Fecha:** 2026-12-08
- **Estado:** Propuesto (pendiente de OK antes de ejecutar)
- **Área:** Onboarding, Inicio, Viaje, Calibrar, Ajustes, dominio de autonomía
- **Origen:** Uso real de la APK (lista del usuario)

---

## 0. Decisiones de diseño confirmadas

1. **Cálculo de calibración:** el dato del usuario pesa **según su fiabilidad**
   (peso = fracción de batería usada; prueba casi completa ≈ medición exacta;
   descarte si < 20 %).
2. **Consistencia de la autonomía inicial:** se interpreta **válida en tus
   condiciones por defecto** (marcha/peso seleccionados en Inicio). Inicio
   mostrará **exactamente** ese número y lo escalará al cambiar marcha/peso. Al
   calibrar, la medición se **convierte** a esas condiciones de referencia.
3. **Calibrar unificada:** solo el **proceso** (medición + condiciones). La ficha
   del vehículo se edita en Onboarding y Ajustes.

---

## 1. Onboarding — separación entre tarjetas de «Tu vehículo»

**Problema:** el contenedor del onboarding no tiene `gap`, así que las `Card`
del `VehicleForm` quedan pegadas.

**Solución:** añadir `gap: space.sm` al estilo del `contentContainerStyle`
([onboarding.tsx](../../src/app/onboarding.tsx) `h.content`). En Ajustes ya hay
`gap: 12`.

---

## 2. Añadir/quitar marchas (onboarding y Ajustes)

**Problema:** el `VehicleForm` solo lista marchas; no permite añadir ni quitar.
Al ser un componente compartido, arreglarlo ahí cubre onboarding y Ajustes.

**Solución** ([VehicleForm.tsx](../../src/ui/VehicleForm.tsx)):
- Botón **«Agregar marcha»** que añade `{ name: "<N>ª", speedKmh: última + 10 }`.
- Botón de borrar por fila (icono), solo si hay **más de 1** marcha.
- Al guardar en Ajustes, **acotar** `selectedGear` a `gears.length - 1` por si se
  quitó la marcha seleccionada.

---

## 3. Onboarding — elegir modo de distancia (GPS / Manual)

**Problema:** `measureMode` solo se cambia en Ajustes; por defecto GPS.

**Solución** ([onboarding.tsx](../../src/app/onboarding.tsx)):
- Nuevo paso **«Medición de distancia»** con dos `Chip` (GPS / Manual).
- El total de pasos pasa de 8 a **9**. Orden: Bienvenida · Autonomía · Reserva ·
  Barras · Detección · **Medición de distancia** · Inactividad · Vehículo ·
  Permisos.
- Se guarda `measureMode` en `finish()`. El paso de permisos puede aclarar que en
  modo Manual no hace falta GPS.

---

## 4. Inicio — texto «Útil»

**Solución** ([index.tsx](../../src/app/(tabs)/index.tsx#L109-L115)):
`Útil: X km de Y km · reserva Z %` (se añade los dos puntos tras «Útil»).

---

## 5. Modal de cerrar viaje — unidades

**Solución** ([trip.tsx](../../src/app/trip.tsx#L152-L199)):
- Etiqueta **«Km recorridos (km)»**.
- Etiqueta **«Peso (kg)»**.
- La marcha ya muestra su nombre (sin unidad).

---

## 6. Calibrar unificada (fusiona «Calibrar» + «Prueba de autonomía»)

**Problema:** dos pantallas hacen casi lo mismo; «Calibrar» no explica el
propósito y «Prueba de autonomía» duplica la medición.

**Solución:** una sola vista **«Calibrar»** ([calibrate.tsx](../../src/app/calibrate.tsx))
que reúne:
1. **Para qué sirve** (texto duplicado de la prueba).
2. **Pasos** (carga al 100 %, registra km, indica nivel final).
3. **Ciclo actual**: km recorridos.
4. **Nivel final**: barras del tablero o SOC real (si hay BMS).
5. **Condiciones**: chips de marcha y peso (por defecto la selección de Inicio).
6. **Vista previa** de la autonomía resultante.
7. **Aplicar**: guarda autonomía, registra la muestra y fija el nivel final.

Se **elimina** `range-test.tsx`, su `Stack.Screen` en [_layout.tsx](../../src/app/_layout.tsx)
y el botón que enlazaba a ella.

---

## 7. Cálculo de la calibración (que el dato del usuario sirva)

**Problema actual:** `updateRange()` mezcla con **peso fijo** `alpha = 0.3`
(el valor inicial pesa **70 %**), y «Calibrar» **no** convierte la medición a las
condiciones de referencia → el número que muestra Inicio no cuadra con la
autonomía inicial.

**Modelo nuevo** (en [range.ts](../../src/domain/range.ts), conversión con
`consumptionRatio` de [consumption.ts](../../src/domain/consumption.ts)):

```
medidoTest  = kmCiclo / fraccionUsada            // autonomía en las condiciones de la prueba
medidoRef   = medidoTest * consumptionRatio(model, condicionesPrueba)  // llevada a la referencia
peso        = min(1, fraccionUsada)              // fiabilidad (descarte si < 0.2)
rangoNuevo  = (1 - peso) * rangoActual + peso * medidoRef
```

- Batería **casi agotada** (fracción ≈ 1) → `peso ≈ 1` → la autonomía pasa a ser
  **casi exactamente** lo medido.
- Fr**a**cción pequeña → corrige poco (y se descarta si < 20 %).
- La **conversión** hace que la marcha/peso introducidos **cuenten** y que el
  número mostrado en Inicio sea coherente.

Firma final de `updateRange(current, kmCicloEnRef, fraccionUsada)`; la pantalla
pasa `kmCiclo * consumptionRatio(...)`.

---

## 8. Consistencia de la «autonomía inicial» en toda la app

**Problema:** al fijar la autonomía inicial, Inicio muestra un número distinto
(p. ej. 60 → 74) porque la referencia física del modelo no coincide con las
condiciones por defecto.

**Solución:** la **referencia (`rangeModel.ref`) = condiciones por defecto
(marcha/peso seleccionados) en el momento de fijar la autonomía**. Así
`consumptionRatio(ref) = 1` y el total en Inicio = **exactamente** `rangeKm`.

- **Onboarding** (`finish`): guarda `rangeModel = resolveParams(topSpeed, ref)`
  con `ref = { gears[0].speedKmh, weightPresets[0].kg }` (selección por defecto).
- **Ajustes** (`save`): si el usuario **cambia** la autonomía, se recalcula `ref`
  con la **selección actual**; si no la cambia, `ref` se **conserva** (para que
  los chips de marcha/peso sigan escalando el total).
- **Calibrar** **no** toca `ref` (solo `rangeKm`, ya convertido).

Resultado: el número fijado aparece igual en onboarding, Ajustes e Inicio, y solo
cambia al elegir otra marcha/peso (que es el objetivo del modelo).

---

## 9. Botón «Restablecer» 

**Problema:** `resetAll()` sí borra los datos, pero [_layout.tsx](../../src/app/_layout.tsx)
solo redirige a onboarding **una vez al arrancar** (`gated.current`) y no vuelve a
leer `onboarded` → la app no «vuelve a cero».

**Solución** ([settings.tsx](../../src/app/(tabs)/settings.tsx) `reset`): tras
`resetAll()`, además de `refresh()`, **navegar a `/onboarding`**
(`router.replace("/onboarding")`). Así la app queda como recién instalada y el
usuario reconfigura desde cero.

---

## 10. Ajustes — pie de guardado y tarjetas colapsables

**Problema:** el botón de guardar tiene demasiado margen inferior y todas las
secciones están expandidas (pantalla muy larga).

**Solución** ([settings.tsx](../../src/app/(tabs)/settings.tsx)):
- Reducir el `paddingBottom` del pie fijo de `insets.bottom + space.sm` a
  `insets.bottom + space.xs`.
- Nuevo componente **`Collapsible`** (en [components.tsx](../../src/ui/components.tsx)):
  cabecera pulsable con título + chevron y contenido con **altura animada**
  (curva `cubic-bezier(0.22,1,0.36,1)`), coherente con el resto de la UI.
- Reestructurar Ajustes en bloques colapsables, **todos cerrados por defecto**:
  Autonomía y reserva · Detección automática · Medición de distancia ·
  Batería (BMS) · Vehículo · Datos y respaldo · Sistema · Acerca de ·
  Zona peligrosa.

---

## Etapas de ejecución (commit + revisión por etapa)

1. **Onboarding** (#1 margen, #2 se comparte con 4, #3 modo distancia, #8 ref).
2. **Vehículo/marchas** (#2 en `VehicleForm`).
3. **Inicio y viaje** (#4, #5).
4. **Dominio + Calibrar** (#6, #7).
5. **Ajustes** (#8, #9, #10).
6. **Verificación:** `npm run typecheck`, `npm run lint`, `npm test` en verde.

---

## Verificación

- `npm run typecheck` → 0 errores.
- `npm run lint` → 0 errores / 0 avisos.
- `npm test` → verde (incluye nuevos tests del cálculo de calibración).
- Comprobar a mano: onboarding (márgenes, marchas, modo distancia), Inicio
  (mismo número que la autonomía inicial, texto «Útil:»), modal de cierre (unidades),
  Calibrar (dato del usuario manda), Restablecer (vuelve a onboarding), Ajustes
  (colapsables y pie).
