export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("es-BO");
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-BO");
}

const UNIDADES_RELATIVAS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];
const relativo = new Intl.RelativeTimeFormat("es", { numeric: "always" });

/** "hace 13 horas", "hace 1 día"... */
export function formatRelativeTime(value: string, now = Date.now()): string {
  const segundos = Math.max(0, (now - new Date(value).getTime()) / 1000);
  for (const [unidad, tamano] of UNIDADES_RELATIVAS) {
    if (segundos >= tamano) {
      return relativo.format(-Math.floor(segundos / tamano), unidad);
    }
  }
  return "hace un momento";
}
