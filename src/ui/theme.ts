export const colors = { bg: '#0f1720', card: '#1b2631', text: '#f2f5f7', muted: '#93a1ad',
  ok: '#3ecf8e', warn: '#f5b942', crit: '#ef5b5b', accent: '#4aa3ff' };
export const levelColor = (pct: number) => (pct >= 0.95 ? colors.crit : pct >= 0.7 ? colors.warn : colors.ok);
