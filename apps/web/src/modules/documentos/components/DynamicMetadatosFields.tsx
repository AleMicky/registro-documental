import { SlidersHorizontal } from "lucide-react";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { CatMetadatoCampo } from "@/modules/catalogos";
import { dedupeMetadatosCampos } from "../utils/metadatos.utils";

const NONE_OPTION = "__NONE__";

interface DynamicMetadatosFieldsProps {
  campos: CatMetadatoCampo[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  onChange: (clave: string, value: unknown) => void;
}

export function DynamicMetadatosFields({
  campos,
  values,
  errors,
  disabled = false,
  onChange,
}: DynamicMetadatosFieldsProps) {
  const uniqueCampos = dedupeMetadatosCampos(campos);

  if (uniqueCampos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <SlidersHorizontal className="size-3.5 text-primary" />
          Metadatos adicionales
        </div>
        <Badge variant="outline" className="text-[10px] font-normal">
          {uniqueCampos.length} campo{uniqueCampos.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {uniqueCampos.map((campo) => {
          const rawVal = values[campo.clave];
          const strVal =
            rawVal === undefined || rawVal === null ? "" : String(rawVal);
          const fieldError = errors[campo.clave];
          const inputId = `dyn-meta-${campo.clave}`;

          if (campo.tipoDato === "TEXTAREA") {
            return (
              <div key={campo.id} className="sm:col-span-2">
                <FormField
                  label={campo.etiqueta}
                  htmlFor={inputId}
                  required={campo.obligatorio}
                  error={fieldError}
                >
                  <textarea
                    id={inputId}
                    rows={2}
                    disabled={disabled}
                    value={strVal}
                    placeholder={campo.descripcion ?? ""}
                    onChange={(e) => onChange(campo.clave, e.target.value)}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </FormField>
              </div>
            );
          }

          if (campo.tipoDato === "BOOLEANO") {
            const boolVal = rawVal === true || rawVal === "true";
            return (
              <div
                key={campo.id}
                className="flex items-center justify-between rounded-md border bg-background px-3 py-2"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-medium">{campo.etiqueta}</div>
                  {campo.descripcion && (
                    <div className="truncate text-[11px] text-muted-foreground">
                      {campo.descripcion}
                    </div>
                  )}
                </div>
                <Switch
                  checked={boolVal}
                  disabled={disabled}
                  onCheckedChange={(checked) => onChange(campo.clave, checked)}
                />
              </div>
            );
          }

          if (campo.tipoDato === "SELECCION") {
            return (
              <FormField
                key={campo.id}
                label={campo.etiqueta}
                required={campo.obligatorio}
                error={fieldError}
              >
                <Select
                  value={strVal || NONE_OPTION}
                  disabled={disabled}
                  onValueChange={(v) =>
                    onChange(campo.clave, v === NONE_OPTION ? "" : v)
                  }
                >
                  <SelectTrigger className="w-full bg-background">
                    <SelectValue
                      placeholder={campo.descripcion || "Seleccionar opción"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_OPTION}>Sin especificar</SelectItem>
                    {campo.opciones.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            );
          }

          const htmlType =
            campo.tipoDato === "FECHA"
              ? "date"
              : campo.tipoDato === "NUMERO" || campo.tipoDato === "MONEDA"
                ? "number"
                : "text";

          return (
            <FormField
              key={campo.id}
              label={campo.etiqueta}
              htmlFor={inputId}
              required={campo.obligatorio}
              error={fieldError}
            >
              <Input
                id={inputId}
                type={htmlType}
                step={campo.tipoDato === "MONEDA" ? "0.01" : "any"}
                disabled={disabled}
                value={strVal}
                placeholder={campo.descripcion ?? ""}
                className="bg-background"
                onChange={(e) => onChange(campo.clave, e.target.value)}
              />
            </FormField>
          );
        })}
      </div>
    </div>
  );
}
