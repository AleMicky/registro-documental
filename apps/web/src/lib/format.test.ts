import { expect, test } from "bun:test";
import { formatRelativeTime } from "./format";

test("expresa el tiempo transcurrido en la unidad mayor", () => {
  const ahora = Date.parse("2026-12-30T12:00:00Z");
  const hace = (fecha: string) => formatRelativeTime(fecha, ahora);
  expect(hace("2026-12-30T11:59:40Z")).toBe("hace un momento");
  expect(hace("2026-12-30T11:59:00Z")).toBe("hace 1 minuto");
  expect(hace("2026-12-29T23:00:00.000+0000")).toBe("hace 13 horas");
  expect(hace("2026-12-29T11:00:00Z")).toBe("hace 1 día");
  // Reloj del servidor adelantado.
  expect(hace("2026-12-30T12:05:00Z")).toBe("hace un momento");
});
