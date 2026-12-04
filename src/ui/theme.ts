export const colors = {
  // Gradiente de fondo (sutil, azul-grafito)
  gradTop: "#0d1522",
  gradMid: "#0f1720",
  gradBottom: "#121a26",

  // Vidrio
  glass: "rgba(255,255,255,0.06)",
  glassStrong: "rgba(255,255,255,0.10)",
  glassBorder: "rgba(255,255,255,0.14)",
  glassHighlight: "rgba(255,255,255,0.22)",

  // Texto
  text: "#f2f5f7",
  muted: "#93a1ad",

  // Acentos
  accent: "#3b82f6", // azul eléctrico
  accent2: "#22d3ee", // cian de apoyo
  ok: "#39d98a", // verde neón
  warn: "#f5b942",
  crit: "#ef5b5b",

  // Compatibilidad con usos previos
  bg: "#0f1720",
  card: "rgba(255,255,255,0.06)",
};

export const radius = { sm: 12, md: 16, lg: 22 };
export const space = { xs: 6, sm: 10, md: 16, lg: 24 };

export const levelColor = (pct: number) =>
  pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok;
