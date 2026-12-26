export const colors = {
  // Paleta Dark Automotive
  background: "#080808",
  backgroundSecondary: "#101010",
  surface: "#181818",
  surfaceAlt: "#202020",
  surfaceBorder: "#303030",

  text: "#F5F5F5",
  muted: "#888888",
  disabled: "#555555",

  accent: "#00F0E8", // Cian Eléctrico
  ok: "#39B86A",
  warn: "#F4511E",
  crit: "#E53935",

  // Alias temporales para compatibilidad durante la migración
  bg: "#080808",
  card: "#181818",
  glassBorder: "#303030",
  glassStrong: "rgba(255,255,255,0.05)",
  accent2: "#39B86A", // Mapeado a ok (anteriormente verde neón)

  // Tokens de compatibilidad para evitar errores de compilación
  gradTop: "#0d1117",
  gradMid: "#0a0c10",
  gradBottom: "#000000",
  glass: "rgba(255,255,255,0.06)",
  glassHighlight: "rgba(255,255,255,0.05)",
  track: "rgba(255,255,255,0.10)",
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

// Escala tipográfica centralizada
export const type = {
  hero: 54,
  big: 32,
  title: 24,
  label: 18,
  body: 16,
  small: 14,
  caption: 12,
  lcd: "DSEG7-Classic",
};

export const digitalType = {
  hero: 64,
  gauge: 52,
  big: 30,
  medium: 24,
  small: 18,
};

// Efectos Dark Automotive
export const effects = {
  digitalGlow: {
    textShadowColor: "rgba(0, 240, 232, 0.18)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
  border: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
};

// Neumorfismo DEPRECATED - Se mantiene estructura vacía para evitar errores de importación inmediatos
export const neu = {
  out: {},
  outSm: {},
  in: {},
  inSm: {},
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
