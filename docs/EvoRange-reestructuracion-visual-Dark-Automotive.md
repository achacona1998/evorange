# EvoRange --- Especificación de reestructuración visual

## Migración de Cyber-Neon Neumorphism a Dark Automotive Digital Dashboard

**Proyecto:** EvoRange\
**Plataforma:** React Native + Expo Router\
**Tipo:** Especificación técnica para agente de desarrollo\
**Estado:** Propuesta de implementación\
**Prioridad:** Alta --- tipografía digital Seven Segment

------------------------------------------------------------------------

## 1. Objetivo

Reestructurar la interfaz de EvoRange para sustituir la estética
**Cyber-Neon Neumorphism** por **Dark Automotive Digital Dashboard**,
tomando como referencia las dos capturas de velocímetro compartidas.

No se debe copiar literalmente una aplicación de velocímetro. EvoRange
mide autonomía y registra recorridos; debe conservar su identidad
funcional y presentar sus propios datos mediante el lenguaje visual de
las referencias.

El resultado debe tener:

-   Fondo negro profundo y superficies gris oscuro.
-   Cian eléctrico como acento principal.
-   Tipografía sans-serif para textos y etiquetas.
-   Tipografía real de siete segmentos para valores numéricos.
-   Instrumentación circular o semicircular.
-   Componentes planos, sin relieve neumórfico.
-   Glow limitado a datos y estados destacados.
-   Navegación inferior oscura con selección cian.
-   Conservación de lógica, persistencia, navegación, Haptics y
    accesibilidad.

**Requisito visual prioritario:** los números deben parecer los displays
LCD de las imágenes. No sustituir Seven Segment por `monospace`, Roboto
Bold ni otra tipografía convencional.

## 2. Principios y límites

### 2.1 Cambiar presentación, no comportamiento

Esta tarea es principalmente visual. No reescribir ni alterar sin
necesidad:

-   Cálculos de autonomía y distancia.
-   Registro, inicio y finalización de viajes.
-   Seguimiento GPS y permisos.
-   Persistencia de ajustes.
-   Repositorios y consultas de estado.
-   Notificaciones y navegación.
-   Validaciones de formularios.
-   Haptics y accesibilidad.

Conservar los contratos de props y las interfaces públicas de los
componentes siempre que sea posible.

### 2.2 No inventar datos

El dashboard contiene valores de telemetría que actualmente son
estáticos o de ejemplo. No presentarlos como datos reales ni inventar
cálculos o fuentes durante el rediseño.

### 2.3 Retirar el neumorfismo

No conservar el neumorfismo como segunda identidad visual:

-   No usar `neu.out`, `neu.in`, `neu.outSm` ni `neu.inSm` en
    componentes migrados.
-   No hundir controles al seleccionarlos.
-   No usar sombras profundas para simular superficies físicas.
-   No mantener el verde neón como acento permanente.
-   No aplicar glassmorphism de forma generalizada.

Antes de eliminar exports antiguos, buscar todos sus usos en el
repositorio.

------------------------------------------------------------------------

## 3. Dirección de arte

**Nombre:** Dark Automotive Digital Dashboard.

Inspiración: - Panel de instrumentos de motocicleta moderna. -
Velocímetro digital. - Odómetro LCD. - Instrumentación de alto
contraste. - Interfaz técnica, deportiva y funcional.

La interfaz debe sentirse como un panel electrónico integrado, no como
un conjunto de tarjetas flotantes.

### 3.1 Paleta propuesta

Centralizar los colores en `theme.ts`. Estos valores son una base visual
que debe probarse en dispositivos reales.

  Token                   Valor       Uso
  ----------------------- ----------- ----------------------------
  `background`            `#080808`   Fondo principal
  `backgroundSecondary`   `#101010`   Zonas secundarias
  `surface`               `#181818`   Paneles y controles
  `surfaceAlt`            `#202020`   Superficies alternativas
  `surfaceBorder`         `#303030`   Bordes y separadores
  `accent`                `#00F0E8`   Acento cian
  `text`                  `#F5F5F5`   Texto principal
  `muted`                 `#888888`   Texto e iconos secundarios
  `disabled`              `#555555`   Elementos deshabilitados
  `warn`                  `#F4511E`   Advertencia
  `crit`                  `#E53935`   Estado crítico
  `ok`                    `#39B86A`   Estado positivo puntual

Reglas: 1. El cian es el color principal de interacción y datos
destacados. 2. El odómetro deja de usar verde neón como color
permanente. 3. Los valores secundarios pueden ser gris claro. 4. Naranja
y rojo se reservan para advertencias y estados críticos. 5. No usar glow
para compensar contraste insuficiente. 6. Migrar los valores actuales
(`#0d1117`, `#1c2736`, `#141d2b`, `#00f2ff`, `#39ff14`) de forma
centralizada.

------------------------------------------------------------------------

## 4. Tipografía: requisito principal

Se utilizarán dos familias tipográficas.

### 4.1 Tipografía general

Usar una sans-serif limpia para títulos, etiquetas, botones, mensajes,
formularios, navegación y textos de ayuda.

Preferencia: Roboto si ya está disponible o puede incorporarse de forma
consistente. Si no, usar la fuente de sistema como alternativa. No
bloquear el rediseño por incorporar una familia adicional.

### 4.2 Tipografía numérica Seven Segment

Primera opción: **DSEG7 Classic**.

Debe utilizarse en: - Autonomía restante. - Odómetro. - Duración. -
Distancia. - Velocidad promedio. - Velocidad máxima. - Otros valores de
telemetría numéricos destacados.

No utilizarla en párrafos, títulos normales, botones ni etiquetas.

### 4.3 Fuente, licencia y caracteres

Antes de incorporar la fuente:

1.  Verificar licencia y condiciones de redistribución.
2.  Obtener el TTF desde una fuente legítima.
3.  Confirmar que corresponde a DSEG7 Classic.
4.  Verificar dígitos, punto decimal, dos puntos, guion y caracteres de
    sustitución.
5.  Probar Android e iOS.
6.  Comprobar que los segmentos no se recortan.

Ruta propuesta:

``` text
assets/
  fonts/
    DSEG7Classic-Bold.ttf
```

El nombre es orientativo y debe coincidir con el archivo real. No
inventar ni generar un archivo de fuente.

### 4.4 Carga en Expo

Cargar la fuente una sola vez en el layout raíz, no en cada pantalla.
Integrar con el mecanismo de fuentes existente si lo hay.

Ejemplo orientativo:

``` tsx
import { useFonts } from "expo-font";

const [fontsLoaded] = useFonts({
  DSEG7: require("../assets/fonts/DSEG7Classic-Bold.ttf"),
});

if (!fontsLoaded) return null;
```

Ajustar la ruta relativa a la ubicación real del layout raíz. Respetar
el splash/loading existente y evitar mostrar el dashboard con una fuente
incorrecta durante la carga.

### 4.5 Escala inicial

  Token        Tamaño inicial Uso
  ---------- ---------------- ----------------------------
  `hero`            54--64 px Autonomía principal
  `gauge`           44--54 px Valor dentro del indicador
  `big`             26--32 px Telemetría principal
  `medium`          20--24 px Datos secundarios
  `small`           16--18 px Odómetro compacto

Probar anchos, decimales y escalado de accesibilidad. Evitar que `85.4`,
`120.0` o `--.-` se corten en pantallas pequeñas.

------------------------------------------------------------------------

## 5. Arquitectura y archivos

Los archivos compartidos identifican esta estructura aproximada:

``` text
ui/
  components.tsx
  theme.ts
  Surface.tsx
  GlassSurface.tsx
  RangeGauge.tsx

app/
  _layout.tsx
  (tabs)/
    _layout.tsx
    index.tsx
```

La estructura real puede diferir. Localizar los archivos antes de
editar; no asumir rutas no verificadas.

  -----------------------------------------------------------------------
  Archivo                             Intervención
  ----------------------------------- -----------------------------------
  `theme.ts`                          Tokens de color, tipografía, radios
                                      y efectos

  `components.tsx`                    Estilos de componentes
                                      reutilizables

  `Surface.tsx`                       Superficie plana, sin elevación

  `GlassSurface.tsx`                  Simplificar o conservar solo para
                                      casos justificados

  `RangeGauge.tsx`                    Rediseñar indicador de autonomía

  `index.tsx`                         Reorganizar visualmente el
                                      dashboard

  Layout de tabs                      Rediseñar dock inferior

  Layout raíz                         Registrar y cargar DSEG7
  -----------------------------------------------------------------------

Buscar todos los usos de `colors`, `neu`, `glass`, `veil`, `Surface`,
`GlassSurface`, `Btn`, `Chip` y `StatTile` antes de retirar tokens o
componentes.

------------------------------------------------------------------------

## 6. Nuevo `theme.ts`

Estructura conceptual; adaptar nombres a las convenciones reales del
proyecto y actualizar las referencias afectadas.

``` tsx
export const colors = {
  background: "#080808",
  backgroundSecondary: "#101010",
  surface: "#181818",
  surfaceAlt: "#202020",
  surfaceBorder: "#303030",

  text: "#F5F5F5",
  muted: "#888888",
  disabled: "#555555",

  accent: "#00F0E8",
  ok: "#39B86A",
  warn: "#F4511E",
  crit: "#E53935",

  // Alias temporales si hacen falta durante la migración.
  bg: "#080808",
  card: "#181818",
};

export const fonts = {
  primary: "System",
  digital: "DSEG7",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
  pill: 999,
};

export const space = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const type = {
  hero: 54,
  big: 32,
  title: 24,
  label: 18,
  body: 16,
  small: 14,
  caption: 12,
};

export const digitalType = {
  hero: 64,
  gauge: 52,
  big: 30,
  medium: 24,
  small: 18,
};
```

### Efectos

Sustituir la dependencia generalizada de `neu` por: - Bordes de 1 px. -
Separadores gris oscuro. - Glow cian sutil y selectivo. - Sin sombras
negras profundas. - Sin sombras claras compensadas. - Sin elevación
Android para crear relieve.

Glow opcional de referencia:

``` tsx
digitalGlow: {
  textShadowColor: "rgba(0, 240, 232, 0.18)",
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 5,
}
```

La legibilidad debe ser correcta incluso sin glow.

### Colores por nivel de autonomía

Revisar `levelColor` antes de modificarlo. Actualmente recibe
`1 - remaining`, por lo que no se deben invertir accidentalmente los
estados.

Se puede presentar: - Cian: estado normal. - Naranja: advertencia. -
Rojo: crítico.

Conservar los umbrales y la semántica actuales salvo aprobación
explícita para cambiarlos.

------------------------------------------------------------------------

## 7. Componentes compartidos (`components.tsx`)

Actualizar la presentación manteniendo firmas públicas, callbacks,
Haptics y accesibilidad.

### `Card`

-   Superficie plana gris oscuro.
-   Borde sutil.
-   Radio de 16--20 px.
-   Sin sombras neumórficas.
-   `blur` excepcional, no predeterminado.
-   Revisar que `style` se aplique también en la rama `blur`;
    actualmente esa rama no lo pasa a `GlassSurface`.

### `Label`

-   Sans-serif.
-   Gris secundario.
-   Peso medium/semibold.
-   Tamaño pequeño.
-   Sin efectos.

### `NeuInput`

Mantener temporalmente el nombre para no romper imports.

-   Fondo `surface`.
-   Borde de 1 px `surfaceBorder`.
-   Radio de 12 px.
-   Texto blanco.
-   Placeholder gris.
-   Sin sombra interior.
-   Estado disabled con opacidad.
-   Conservar `TextInputProps`.

### `SwitchRow`

-   Eliminar contenedor hundido.
-   Mantener `Switch` nativo.
-   Track inactivo gris.
-   Track activo cian translúcido.
-   Thumb activo cian.
-   Mantener Haptics y `onValueChange`.

### `Btn`

Mantener `kind`: `primary`, `danger`, `ghost`, `soft`; y `size`: `md`,
`sm`.

-   **Primary:** cian sólido, texto negro bold, radio pill, sin sombra.
-   **Danger:** rojo o superficie oscura con texto rojo según jerarquía;
    nunca presentar una acción destructiva como primary cian.
-   **Soft:** fondo gris oscuro, texto blanco y borde discreto.
-   **Ghost:** fondo transparente y texto gris/blanco.

Estado pressed: ligera variación de opacidad o escala, no hundimiento.
Mantener accesibilidad, Haptics y callback.

### `Muted`

Conservar `useRange` y la lógica de estado. Revisar solo el
color/contraste.

### `StatTile`

-   Icono secundario gris/blanco.
-   Etiqueta sans-serif.
-   Valor Seven Segment.
-   Cian para datos destacados.
-   Unidad más pequeña y gris.
-   Sin tarjeta flotante individual.

Si `value` contiene unidad embebida, no romper la API sin actualizar
todos los usos.

### `Chip`

-   Fondo gris oscuro.
-   Borde transparente/gris inactivo.
-   Borde cian activo.
-   Texto gris/blanco inactivo.
-   Texto cian activo.
-   Sin `neu.inSm` ni `neu.outSm`.
-   Pressed mediante opacidad.
-   Mantener Haptics y callback.

### `EmptyState`

-   Superficie plana.
-   Icono cian discreto.
-   Texto centrado.
-   Borde discontinuo solo si aporta claridad.
-   Sin relieve.

### `IconButton`

-   Fondo gris oscuro o transparente.
-   Icono gris/blanco.
-   Sin sombras neumórficas.
-   Mantener `hitSlop`, accesibilidad y Haptics.

### `Collapsible`

-   Mantener animación de altura y rotación.
-   Mantener easing actual.
-   Superficie plana y separador sutil.
-   Cabecera sans-serif blanca.
-   Chevron gris.
-   Sin relieve al pulsar.

------------------------------------------------------------------------

## 8. `Surface.tsx`

Actualmente `Surface` utiliza `neu.out`. Esto debe retirarse.

Nuevo comportamiento: - Fondo `surface` o `surfaceAlt`. - Borde sutil. -
Radio uniforme. - Padding existente. - `flush` intacto. - Acento lateral
opcional intacto. - Sin `neu.out`, elevación ni sombras.

Ejemplo:

``` tsx
wrap: {
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.surfaceBorder,
  backgroundColor: colors.surface,
}
```

Verificar las pantallas que usan `Surface`.

------------------------------------------------------------------------

## 9. `GlassSurface.tsx`

El nuevo diseño no depende del cristal.

Buscar todos sus usos y decidir: 1. Si no hay usos necesarios,
simplificarlo o retirarlo tras actualizar imports. 2. Si el blur aporta
valor en un modal o superposición, conservarlo como excepción. 3. No
usar el barrido de luz (`sheen`) en tarjetas normales ni en el
dashboard. 4. No utilizarlo como alternativa general a `Surface`.

No introducir dependencias nuevas de blur o gradientes.

------------------------------------------------------------------------

## 10. `RangeGauge.tsx` --- Indicador principal

### Función que debe conservar

Props actuales:

``` tsx
{
  left: number | null;
  usable: number | null;
  size?: number;
  stroke?: number;
  label?: string;
}
```

Conservar: - Cálculo de `remaining`. - Protección del rango 0--1. -
Animación del progreso. - Estado sin datos. - Etiqueta de
accesibilidad. - Tamaños configurables. - Actualización del valor
animado.

No alterar el significado de `left` ni `usable`.

### Nuevo diseño

La referencia utiliza: - Track gris oscuro. - Marcas de escala. -
Segmento de progreso cian. - Advertencia naranja/roja. - Centro
oscuro. - Valor Seven Segment. - Etiqueta secundaria.

Para EvoRange representa **autonomía restante**, no velocidad.

Recomendación: - Dial circular abierto en la zona inferior o
semicircular si la composición lo requiere. - Arco de fondo gris
oscuro. - Progreso cian. - Zona de advertencia naranja/roja cuando
corresponda. - Marcas principales y secundarias finas. - Valor central
DSEG7. - Etiqueta `KM RESTANTES` sans-serif. - Sin disco exterior
elevado ni sombra neumórfica.

No inventar valores de escala. Si se añaden divisiones, calcular su
posición a partir de una escala relativa a `usable` y documentar su
significado.

Mantener animación fluida y colores derivados del estado existente.

### Responsive

-   Adaptar el tamaño del número al gauge.
-   Evitar recortes en pantallas estrechas.
-   Mantener centro geométrico.
-   Evitar solapamiento entre valor y etiqueta.

------------------------------------------------------------------------

## 11. `index.tsx` --- Dashboard

Conservar lógica de negocio y rediseñar la composición.

### Jerarquía recomendada

1.  Indicador principal de autonomía.
2.  Odómetro total.
3.  Telemetría 2 × 2.
4.  Selectores de marcha y peso/carga.
5.  Acción principal.
6.  Acciones secundarias.

### Héroe

-   Centrado.
-   Fondo negro.
-   Gauge protagonista.
-   Valor DSEG7.
-   Cian principal.
-   Etiqueta gris.
-   Sin superficie neumórfica exterior.

Se puede mantener la animación de entrada actual si no afecta al
rendimiento.

### Odómetro

Conservar la condición:

``` tsx
odoBase != null
```

Conservar el cálculo:

``` tsx
(odoBase + (odoSince.data ?? 0))
  .toFixed(0)
  .padStart(6, "0")
```

Cambios visuales: - Fuente DSEG7. - Segmentos activos gris claro o cian
suave. - Fondo negro. - Evitar marcos gruesos por dígito. - Si se
mantienen cajas individuales, deben ser discretas y uniformes. - Unidad
`km` en gris y sans-serif.

No cambiar origen de datos ni semántica.

### Telemetría 2 × 2

Conservar: - Tiempo activo. - Distancia. - Velocidad promedio. -
Velocidad máxima.

Diseño: - Sin tarjeta neumórfica exterior. - Fondo negro integrado. -
Dos columnas y dos filas. - Separadores gris oscuro. - Etiquetas
sans-serif. - Valores DSEG7. - Unidades sans-serif y grises. - Iconos
opcionales en blanco/gris.

No inventar datos ni cálculos.

### Selectores

Conservar `gears`, `selectedGear`, `weightPresets`, `selectedWeight`,
`saveSetting`, `weightPresetLabel` y `refresh`. Cambiar solo estilos.

### Acción principal

Conservar la lógica condicional: - Viaje activo: `VER VIAJE ACTIVO`. -
Modo manual: `REGISTRAR VIAJE`. - En otro caso: `COMIENZO`.

Primary cian sólido, grande, redondeado y con texto negro. No modificar
`onStart`, `onRegister` ni sus flujos.

### Acciones secundarias

Conservar Carga completa, Calibrar y Mantenimiento. Estilo oscuro,
compacto y subordinado al botón principal.

Conservar `TripConditionsModal`, `useSnackbar` y `useDialog`. Actualizar
sus estilos si pertenecen al mismo sistema, sin cambiar contratos.

------------------------------------------------------------------------

## 12. Navegación inferior

Conservar Expo Router y `CustomTabBar`.

Estilo: - Dock horizontal oscuro. - Fondo `#181818`. - Radio aproximado
24--28 px. - Borde fino gris oscuro. - Sin sombras neumórficas. -
Botones con área táctil suficiente. - Iconos blancos/grises inactivos. -
Icono y etiqueta cian activos. - Fondo ligeramente distinto o borde cian
sutil en el activo.

EvoRange conserva sus cuatro destinos: Tablero, Mapa, Stats y Ajustes.
No copiar necesariamente los cuatro selectores de vehículo de la
referencia.

Conservar: - `useSafeAreaInsets`. - Evento `tabPress`. -
`canPreventDefault`. - Navegación por ruta. - `href: null` para
History. - Etiquetas y estado seleccionado.

Verificar Android e iOS para que el dock no tape contenido ni quede
separado en exceso.

------------------------------------------------------------------------

## 13. Iconografía y microinteracciones

-   Mantener `expo-symbols`.
-   Usar iconos lineales o sólidos coherentes.
-   Inactivo: gris.
-   Activo: cian.
-   Mantener Haptics donde ya existen.
-   No simular hundimiento neumórfico.
-   Pressed: opacidad o escala muy ligera.
-   Transiciones breves.
-   Evitar animaciones decorativas que distraigan.

Como EvoRange puede usarse en un vehículo, priorizar lectura rápida,
alto contraste, valores grandes, controles amplios y pocas
distracciones. No fomentar interacción manual durante la conducción.

------------------------------------------------------------------------

## 14. Plan de implementación

### Fase 0 --- Inspección

Antes de editar: 1. Inspeccionar `package.json` y configuración Expo. 2.
Localizar layout raíz y layout de tabs. 3. Buscar usos de `neu`,
`glass`, `Surface`, `GlassSurface`. 4. Identificar mecanismo actual de
carga de fuentes. 5. Comprobar si existe fuente digital en `assets`. 6.
Ejecutar validaciones disponibles. 7. Registrar errores preexistentes.

No asumir que los archivos compartidos coinciden con la última versión
del repositorio.

### Fase 1 --- Tokens y tipografía

1.  Actualizar `theme.ts`.
2.  Centralizar colores y escala tipográfica.
3.  Obtener y validar DSEG7 Classic.
4.  Registrar fuente en layout raíz.
5.  Probar Android e iOS.
6.  Añadir fallback controlado.

**Aceptación:** una pantalla de prueba muestra correctamente dígitos,
decimales y dos puntos con DSEG7.

### Fase 2 --- Superficies y componentes

1.  Rediseñar `Surface.tsx`.
2.  Revisar `GlassSurface.tsx`.
3.  Actualizar `Card`, `NeuInput`, `SwitchRow`, `Btn`, `Chip`,
    `StatTile`, `IconButton`, `EmptyState` y `Collapsible`.

**Aceptación:** los componentes migrados no utilizan sombras
neumórficas.

### Fase 3 --- Gauge y odómetro

1.  Rediseñar `RangeGauge.tsx`.
2.  Conservar cálculo y animación.
3.  Incorporar escala visual coherente.
4.  Incorporar valor DSEG7.
5.  Rediseñar odómetro.
6.  Probar nulos, cero, decimales y valores grandes.

**Aceptación:** mismos datos y estados, nueva presentación de
instrumentación digital.

### Fase 4 --- Dashboard

1.  Ajustar jerarquía y espaciado.
2.  Rediseñar telemetría.
3.  Aplicar DSEG7 a valores numéricos.
4.  Rediseñar selectores y botones.
5.  Conservar animaciones y flujos.

### Fase 5 --- Navegación

1.  Rediseñar dock.
2.  Conservar rutas.
3.  Conservar Safe Areas.
4.  Probar estados activos/inactivos.
5.  Verificar History oculto.

### Fase 6 --- Resto de pantallas

Auditar Mapa, Estadísticas, Historial, Ajustes, Calibración,
Mantenimiento, Viaje activo, modales y diálogos. Extender el sistema sin
reescribir su lógica.

### Fase 7 --- Validación

-   TypeScript y lint si existen scripts.
-   Pruebas existentes.
-   Navegación.
-   Carga de fuentes.
-   Estados sin datos.
-   Distintos anchos de pantalla.
-   Android e iOS.
-   Safe Areas.
-   Contraste.
-   Comparación visual con referencias.

------------------------------------------------------------------------

## 15. Criterios de aceptación

### Identidad

-   [ ] Fondo negro profundo.
-   [ ] Superficies gris oscuro.
-   [ ] Cian como acento principal.
-   [ ] Verde neón retirado como acento permanente.
-   [ ] Naranja/rojo reservado para alertas.

### Tipografía

-   [ ] DSEG7 Classic cargada mediante Expo Font.
-   [ ] Autonomía utiliza DSEG7.
-   [ ] Odómetro utiliza DSEG7.
-   [ ] Telemetría numérica utiliza DSEG7.
-   [ ] Etiquetas y botones usan sans-serif.
-   [ ] Decimales, dos puntos y guiones se muestran correctamente.
-   [ ] Sin recortes ni desbordamientos.
-   [ ] Pruebas Android e iOS.

### Componentes

-   [ ] Sin sombras neumórficas en componentes migrados.
-   [ ] Primary cian sólido.
-   [ ] Chips activos con borde cian.
-   [ ] Inputs planos con borde sutil.
-   [ ] Superficies sin elevación.
-   [ ] Glow discreto.

### Dashboard

-   [ ] Gauge conserva cálculos y animación.
-   [ ] Odómetro conserva cálculo.
-   [ ] Telemetría conserva estructura.
-   [ ] Selectores conservan persistencia.
-   [ ] Botones conservan acciones.
-   [ ] Modales conservan comportamiento.

### Navegación

-   [ ] Expo Router funciona.
-   [ ] Cuatro tabs visibles.
-   [ ] History oculto del dock.
-   [ ] Safe Areas correctas.
-   [ ] Estado activo identificable.

### Calidad

-   [ ] Sin errores nuevos de TypeScript.
-   [ ] Sin imports rotos.
-   [ ] Tokens antiguos revisados.
-   [ ] Sin cambios funcionales no solicitados.
-   [ ] Sin regresiones en GPS, viajes o persistencia.

------------------------------------------------------------------------

## 16. Restricciones para el agente

1.  No reescribir archivos completos sin inspeccionar dependencias.
2.  No eliminar lógica de negocio.
3.  No cambiar nombres de rutas.
4.  No modificar contratos de repositorios ni consultas.
5.  No inventar valores de telemetría.
6.  No cambiar umbrales de autonomía sin aprobación.
7.  No sustituir DSEG7 por monospace.
8.  No aplicar Seven Segment a etiquetas o párrafos.
9.  No conservar neumorfismo en componentes migrados.
10. No añadir librerías innecesarias.
11. No añadir fuentes sin verificar licencia.
12. No eliminar `GlassSurface` sin revisar sus usos.
13. Mantener Haptics y accesibilidad.
14. Mantener Android e iOS.
15. Trabajar por fases y reportar archivos y validaciones.

Si una decisión implica cambiar comportamiento, datos o arquitectura
funcional, detenerse y solicitar aprobación.

------------------------------------------------------------------------

## 17. Entregables

Al terminar, entregar: 1. `theme.ts` actualizado. 2. DSEG7 integrada y
cargada. 3. Componentes compartidos actualizados. 4. `Surface` sin
neumorfismo. 5. `GlassSurface` revisado. 6. `RangeGauge` rediseñado. 7.
Dashboard rediseñado. 8. Navegación inferior rediseñada. 9. Pantallas
pendientes de migración, si las hubiera. 10. Resultados de TypeScript,
lint y pruebas disponibles. 11. Capturas del dashboard en Android y, si
es posible, iOS. 12. Limitaciones y decisiones pendientes.

------------------------------------------------------------------------

## 18. Instrucción inicial para el agente

Antes de implementar, inspecciona el repositorio y confirma que has
localizado los archivos y dependencias descritos en esta especificación.

Presenta primero: - Estructura real de archivos relevante. - Usos
actuales de `neu`, `glass`, `Surface` y `GlassSurface`. - Mecanismo de
carga de fuentes. - Disponibilidad de DSEG7 o necesidad de
incorporarla. - Scripts de validación existentes. - Riesgos de
compatibilidad.

Después implementa por fases, empezando por tokens y tipografía. No
modifiques la lógica funcional de EvoRange. Al terminar cada fase,
ejecuta las validaciones disponibles y comunica archivos modificados,
resultados y bloqueos.

**Prioridad absoluta:** los números deben reproducir el aspecto de los
displays de siete segmentos de las imágenes de referencia. La tipografía
digital no es opcional y no debe sustituirse por una fuente monospace
convencional.
