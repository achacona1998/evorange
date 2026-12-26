export const colors = {
  // Identidad visual EvoRange — Dark Automotive
  background: "#080B0E",
  backgroundSecondary: "#0E2A46",
  surface: "#111A21",
  surfaceAlt: "#17232D",
  surfaceBorder: "#293945",

  text: "#F5F7F8",
  muted: "#91A0AA",
  disabled: "#56636C",

  // Paleta oficial
  accent: "#43AF56",
  ok: "#43AF56",
  warn: "#F4B942",
  crit: "#E53935",

  // Alias de compatibilidad
  bg: "#080B0E",
  card: "#111A21",
  glassBorder: "#293945",
  glassStrong: "rgba(255,255,255,0.06)",
  accent2: "#0E2A46",

  // Gradientes
  gradTop: "#10283A",
  gradMid: "#0A151E",
  gradBottom: "#080B0E",

  // Superficies translúcidas
  glass: "rgba(14,42,70,0.24)",
  glassHighlight: "rgba(255,255,255,0.055)",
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

// Efectos Dark Automotive EvoRange
export const effects = {
  digitalGlow: {
    textShadowColor: "rgba(67,175,86,0.28)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  border: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
};

// Neumorfismo DEPRECATED — compatibilidad
export const neu = {
  out: {},
  outSm: {},
  in: {},
  inSm: {},
};

// Vidrio de botones: tintes según su función
export const glass = {
  primary: {
    tintFrom: "rgba(67,175,86,0.22)",
    tintTo: "rgba(67,175,86,0.10)",
    border: "rgba(67,175,86,0.48)",
  },
  danger: {
    tintFrom: "rgba(229,57,53,0.24)",
    tintTo: "rgba(229,57,53,0.14)",
    border: "rgba(229,57,53,0.50)",
  },
  neutral: {
    tintFrom: "rgba(255,255,255,0.07)",
    tintTo: "rgba(255,255,255,0.04)",
    border: colors.glassBorder,
  },
};

// Velo interior de los botones
export const veil = "rgba(8,17,24,0.42)";

// Estado de autonomía
export const levelColor = (pct: number) =>
  pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok;

// Velo cálido del fondo según el estado de autonomía
export const levelGlow = {
  warn: "rgba(244,185,66,0.16)",
  crit: "rgba(229,57,53,0.22)",
};
