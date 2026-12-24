# Spec: EvoRange Reborn — Rediseño Neumórfico y Nuevas Funciones

**Fecha:** 2026-12-24  
**Estado:** Propuesta  
**Objetivo:** Transformar la UI de EvoRange en una consola física digital de alta tecnología, adoptando el neumorfismo puro, colores neones vibrantes y nuevas capacidades de visualización (Mapa y Estadísticas avanzadas).

---

## 1. Identidad Visual (Cyber-Neon Neumorphism)

### 1.1 Paleta de Colores
- **Fondo Primario:** `#0d1117` (Gris grafito profundo con gradiente radial hacia negro).
- **Superficies:** `#1c2736` (Tono base para elementos con relieve).
- **Acento Principal (Cian Neón):** `#00f2ff` — Para velocidad, progreso y acciones principales.
- **Acento Secundario (Verde Neón):** `#39ff14` — Para autonomía y estados positivos.
- **Crítico (Rojo Neón):** `#ff3131` — Para alertas de batería y límites.
- **Texto:** `#f4f7fa` (Blanco azulado) para lectura; `#9fb0bd` (Gris azulado) para etiquetas.

### 1.2 Tipografía
- **Números de Datos:** Fuente tipo **LCD/Digital-7** (especialmente para velocidad, tiempo y distancia).
- **Interfaz:** Sans-serif geométrica moderna (Inter o similar) para etiquetas y menús.

### 1.3 Neumorfismo (Elevación y Hundimiento)
- **Out (Elevado):** Sombras compensadas (Luz: `-4px -4px 10px rgba(255,255,255,0.05)`, Sombra: `6px 6px 14px rgba(0,0,0,0.6)`).
- **In (Hundido):** Usado para estados activos y pulsaciones (Sombras interiores inversas).

---

## 2. Pantalla de Inicio (Dashboard Principal)

Inspirado en la referencia `new/Screenshot_20261219_085517_Speedometer.jpg`.

### 2.1 Anillo Neumórfico (Velocímetro/Rango)
- **Centro:** Indicador de velocidad digital en fuente LCD gigante.
- **Borde Graduado:** Escala de velocidad (0 a MAX) grabada físicamente.
- **Arco de Autonomía:** Un hilo de luz neón que recorre el interior del anillo según la carga restante.
- **Odómetro:** Debajo de la velocidad, un contador de KM totales con estilo de tambores mecánicos.

### 2.2 Panel de Instrumentos (Grid 2x2)
Integrado directamente en el fondo (sin tarjetas flotantes):
- **Cuadrante 1:** Duración (Tiempo activo).
- **Cuadrante 2:** Distancia (KM del viaje actual).
- **Cuadrante 3:** Velocidad Promedio.
- **Cuadrante 4:** Velocidad Máxima alcanzada.

### 2.3 Botón de Acción Principal
- Botón neumórfico circular o rectangular redondeado con etiqueta **COMIENZO**.
- Efecto de iluminación perimetral en cian neón.

---

## 3. Navegación e Integración de Mapa

### 3.1 Menú Inferior (Dock Flotante)
- Un bloque sólido con relieve neumórfico.
- **Pestañas:**
  1. **Tablero** (Icono de Velocímetro).
  2. **Mapa** (Icono de Mapa/Ubicación).
  3. **Stats** (Icono de Gráfica).
  4. **Ajustes** (Icono de Engranaje).
- **Interacción:** El icono seleccionado se hunde físicamente en el dock y se ilumina.

### 3.2 Sección de Mapa (Nueva Pestaña)
- Integración de `react-native-maps` con estilo **Dark Mode**.
- Capa superior con widgets neumórficos minimalistas:
  - Velocidad actual pequeña en una esquina.
  - Botón "Home" y "Recubrimiento de ruta".

---

## 4. Estadísticas Avanzadas

- **Visualización:** Gráficos de área con gradientes de neón.
- **Tiles de Logros:** Bloques con relieve que destacan el "Mejor Rango", "Velocidad Top" y "Viajes Totales".
- **Histograma de Consumo:** Basado en las `speedBands` ya implementadas en el motor.

---

## 5. Ajustes (Settings)

- **Estilo de Lista Física:** Cada opción de configuración se presenta como un interruptor o control físico encastrado en el panel.
- **Iconografía:** Unificada con el resto de la app (neón + relieve).

---

## 6. Siguientes Pasos (Implementación)
1. **Fase 1:** Actualización del `theme.ts` con nuevos colores, sombras neumórficas y fuentes.
2. **Fase 2:** Refactor de componentes base (`Card`, `Btn`, `StatTile`) para eliminar el efecto Glass y aplicar Neumorfismo.
3. **Fase 3:** Rediseño integral de la pantalla Inicio.
4. **Fase 4:** Implementación de la pestaña Mapa y Estadísticas visuales.
5. **Fase 5:** Pulido de animaciones de hundimiento y transiciones.
