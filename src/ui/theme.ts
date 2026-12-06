export const colors = {
  // Gradiente de fondo (sutil, azul-grafito)
  gradTop: "#0d1522",
  gradMid: "#0f1720",
  gradBottom: "#121a26",

  // Vidrio (solo para el héroe; el resto usa superficies sólidas)
  glass: "rgba(255,255,255,0.06)",
  glassStrong: "rgba(255,255,255,0.10)",
  glassBorder: "rgba(255,255,255,0.14)",
  glassHighlight: "rgba(255,255,255,0.22)",

  // Superficies sólidas: más contraste que el cristal para tarjetas y filas.
  surface: "#141d2b",
  surfaceAlt: "#18222f",
  surfaceBorder: "rgba(255,255,255,0.09)",
  track: "rgba(255,255,255,0.10)",

  // Texto
  text: "#f4f7fa",
  muted: "#9fb0bd",

  // Acentos
  accent: "#3b82f6", // azul eléctrico
  accent2: "#22d3ee", // cian de apoyo
  ok: "#39d98a", // verde neón
  warn: "#f5b942",
  crit: "#ef5b5b",

  // Compatibilidad con usos previos
  bg: "#0f1720",
  card: "#141d2b",
};

export const radius = { sm: 12, md: 16, lg: 22 };
export const space = { xs: 6, sm: 10, md: 16, lg: 24 };

// Neumorfismo. En la New Architecture (RN 0.88) `boxShadow` admite doble sombra
// e `inset`, por lo que el relieve funciona en Android e iOS.
export const neu = {
  // Relieve hacia fuera (elemento "elevado").
  out: "6px 6px 14px rgba(0,0,0,0.55), -4px -4px 10px rgba(255,255,255,0.05)",
  outSm: "3px 3px 7px rgba(0,0,0,0.50), -2px -2px 5px rgba(255,255,255,0.05)",
  // Relieve hacia dentro (elemento "pulsado").
  in: "inset 4px 4px 9px rgba(0,0,0,0.60), inset -3px -3px 8px rgba(255,255,255,0.06)",
  inSm: "inset 2px 2px 5px rgba(0,0,0,0.60), inset -2px -2px 4px rgba(255,255,255,0.06)",
};

export const levelColor = (pct: number) =>
  pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok;
