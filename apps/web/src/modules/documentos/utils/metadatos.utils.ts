import { z } from "zod";
import type { CatMetadatoCampo } from "@/modules/catalogos";

export function dedupeMetadatosCampos(
  campos: CatMetadatoCampo[],
): CatMetadatoCampo[] {
  const byKey = new Map<string, CatMetadatoCampo>();
  for (const campo of campos) {
    const existing = byKey.get(campo.clave);
    if (!existing || campo.tipoDocumentalId !== null) {
      byKey.set(campo.clave, campo);
    }
  }
  return Array.from(byKey.values());
}

export function formatMetadatoValue(
  value: unknown,
  campo?: CatMetadatoCampo,
): string {
  if (value === undefined || value === null || value === "") return "—";
  if (campo?.tipoDato === "BOOLEANO" || typeof value === "boolean") {
    return value === true || value === "true" ? "Sí" : "No";
  }
  if (campo?.tipoDato === "MONEDA") {
    const num = Number(value);
    if (Number.isFinite(num)) {
      return num.toLocaleString("es-BO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }
  return JSON.stringify(value);
}

export function validateDynamicMetadatos(
  campos: CatMetadatoCampo[],
  values: Record<string, unknown>,
): {
  valid: boolean;
  errors: Record<string, string>;
  normalized: Record<string, unknown>;
} {
  const uniqueCampos = dedupeMetadatosCampos(campos);
  const shape: Record<string, z.ZodTypeAny> = {};
  const normalized: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  for (const campo of uniqueCampos) {
    const raw = values[campo.clave];
    const isEmpty =
      raw === undefined ||
      raw === null ||
      (typeof raw === "string" && raw.trim() === "");

    switch (campo.tipoDato) {
      case "TEXTO":
      case "TEXTAREA": {
        const base = z.string().trim().max(2000, "Máximo 2000 caracteres.");
        shape[campo.clave] = campo.obligatorio
          ? base.min(1, `${campo.etiqueta} es obligatorio.`)
          : base.optional();
        const res = shape[campo.clave].safeParse(
          isEmpty ? (campo.obligatorio ? "" : undefined) : String(raw),
        );
        if (!res.success) {
          errors[campo.clave] =
            res.error.issues[0]?.message ?? "Valor inválido.";
        } else if (res.data !== undefined && res.data !== "") {
          normalized[campo.clave] = res.data;
        }
        break;
      }
      case "NUMERO":
      case "MONEDA": {
        if (isEmpty) {
          if (campo.obligatorio) {
            errors[campo.clave] = `${campo.etiqueta} es obligatorio.`;
          }
        } else {
          const parsedNum = Number(String(raw).replace(/,/g, ".").trim());
          const res = z
            .number()
            .finite("Ingrese un número válido.")
            .safeParse(parsedNum);
          if (!res.success) {
            errors[campo.clave] = "Ingrese un valor numérico válido.";
          } else {
            normalized[campo.clave] = res.data;
          }
        }
        break;
      }
      case "FECHA": {
        const schema = z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato esperado: YYYY-MM-DD.");
        if (isEmpty) {
          if (campo.obligatorio) {
            errors[campo.clave] = `${campo.etiqueta} es obligatorio.`;
          }
        } else {
          const res = schema.safeParse(String(raw).trim());
          if (!res.success) {
            errors[campo.clave] =
              res.error.issues[0]?.message ?? "Fecha inválida.";
          } else {
            normalized[campo.clave] = res.data;
          }
        }
        break;
      }
      case "BOOLEANO": {
        if (raw !== undefined && raw !== null && raw !== "") {
          normalized[campo.clave] = raw === true || raw === "true";
        }
        break;
      }
      case "SELECCION": {
        if (isEmpty) {
          if (campo.obligatorio) {
            errors[campo.clave] =
              `Seleccione un valor para ${campo.etiqueta}.`;
          }
        } else {
          const strVal = String(raw).trim();
          if (campo.opciones.length > 0 && !campo.opciones.includes(strVal)) {
            errors[campo.clave] = "Seleccione una opción válida.";
          } else {
            normalized[campo.clave] = strVal;
          }
        }
        break;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized,
  };
}
