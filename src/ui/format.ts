/** Texto relativo simple ("hace X") sin dependencias externas. */
export const timeAgo = (ts: number, now: number = Date.now()): string => {
  const sec = Math.max(0, Math.round((now - ts) / 1000));
  if (sec < 60) return "hace unos segundos";
  const min = Math.round(sec / 60);
  if (min < 60) return "hace " + min + " min";
  const h = Math.round(min / 60);
  if (h < 24) return "hace " + h + " h";
  return "hace " + Math.round(h / 24) + " d";
};

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Formatea fecha y hora en español sin depender de `toLocaleString`, que en
 * Hermes (Android) puede devolver un formato en inglés. Devuelve `dd/mm/aaaa hh:mm`.
 */
export const formatDateTime = (ts: number): string => {
  const d = new Date(ts);
  return (
    two(d.getDate()) +
    "/" +
    two(d.getMonth() + 1) +
    "/" +
    d.getFullYear() +
    " " +
    two(d.getHours()) +
    ":" +
    two(d.getMinutes())
  );
};

/** Formatea solo la hora en español: `hh:mm`. */
export const formatTime = (ts: number): string => {
  const d = new Date(ts);
  return two(d.getHours()) + ":" + two(d.getMinutes());
};

/** Formatea solo la fecha en español: `dd/mm/aaaa`. */
export const formatDate = (ts: number): string => {
  const d = new Date(ts);
  return two(d.getDate()) + "/" + two(d.getMonth() + 1) + "/" + d.getFullYear();
};
