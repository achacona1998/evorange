export const colors = {
  // Gradiente de fondo (sutil, azul-grafito)
  gradTop: "#0d1117",
  gradMid: "#0a0c10",
  gradBottom: "#000000",

  // Vidrio (DEPRECATED - Se mantiene por compatibilidad temporal)
  glass: "rgba(255,255,255,0.06)",
  glassStrong: "rgba(255,255,255,0.10)",
  glassBorder: "rgba(255,255,255,0.03)",
  glassHighlight: "rgba(255,255,255,0.05)",

  // Superficies sólidas
  surface: "#1c2736",
  surfaceAlt: "#141d2b",
  surfaceBorder: "rgba(255,255,255,0.03)",
  // Superficie de controles (botones neumórficos)
  control: "#1c2736",
  track: "rgba(255,255,255,0.10)",

  // Texto
  text: "#f4f7fa",
  muted: "#9fb0bd",

  // Acentos (Cyber-Neon)
  accent: "#00f2ff", // Cian Eléctrico
  accent2: "#39ff14", // Verde Neón
  ok: "#39ff14",
  warn: "#f5b942",
  crit: "#ff3131", // Rojo Neón

  // Compatibilidad con usos previos
  bg: "#0a0c10",
  card: "#1c2736",
};

export const radius = { sm: 12, md: 16, lg: 22 };
export const space = { xs: 6, sm: 10, md: 16, lg: 24 };

// Escala tipográfica centralizada
export const type = {
  hero: 54, // número gigante del anillo
  big: 40, // número destacado
  title: 28, // número de tile en media pantalla
  label: 18, // texto de botones
  body: 16, // texto principal
  small: 14, // secundario
  caption: 13, // etiquetas de sección
};

// Neumorfismo simplificado para máxima compatibilidad (React Native shadow props)
export const neu = {
  // Relieve hacia fuera (elevado)
  out: {
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  outSm: {
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  // Relieve hacia dentro (pulsado) - Simulado con opacidad y color
  in: {
    backgroundColor: "rgba(0,0,0,0.2)",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.3)",
  },
  inSm: {
    backgroundColor: "rgba(0,0,0,0.15)",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.2)",
  },
};

// Vidrio de botones (glass simulado): tinte por rol + borde/glow. El rol solo
// cambia el color; la estructura y el relieve son idénticos en todos.
export const glass = {
  primary: {
    tintFrom: "rgba(59,130,246,0.22)", // accent @ 22%
    tintTo: "rgba(34,211,238,0.18)", // accent2 @ 18%
    border: "rgba(34,211,238,0.45)",
  },
  danger: {
    tintFrom: "rgba(239,91,91,0.24)", // crit @ 24%
    tintTo: "rgba(239,91,91,0.14)",
    border: "rgba(239,91,91,0.50)",
  },
  neutral: {
    tintFrom: "rgba(255,255,255,0.07)",
    tintTo: "rgba(255,255,255,0.04)",
    border: colors.glassBorder,
  },
};

// Velo interior de los botones: capa oscura translúcida que asegura el
// contraste del texto sobre el vidrio translúcido.
export const veil = "rgba(11,18,28,0.32)";

export const levelColor = (pct: number) =>
  pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok;

// Velo cálido del fondo según el estado de autonomía: se aclara cuando la
// autonomía baja (ámbar) y más si entra en zona crítica (rojo).
export const levelGlow = {
  warn: "rgba(245,185,66,0.20)",
  crit: "rgba(239,91,91,0.26)",
};
