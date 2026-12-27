import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSitioEsquemaEditorCardModel } from "@/modules/repositorio/hooks/sitio-esquema-editor-card/useSitioEsquemaEditorCardModel";

interface SitioEsquemaEditorCardSelectProps {
  fieldItem: {
    orden: number;
    tipo: "PREFIJO_FIJO" | "METADATO" | "GESTION" | "CORRELATIVO" | "REVISION";
    etiqueta: string;
    valorFijo: string;
    campoClave: string;
    usaEnCorrelativo: boolean;
    obligatorio: boolean;
  } & Record<"id", string> & { disabled?: boolean | undefined };
  form: ReturnType<typeof useSitioEsquemaEditorCardModel>["form"];
  idx: number;
  tipo: "PREFIJO_FIJO" | "METADATO" | "GESTION" | "CORRELATIVO" | "REVISION";
  metadataFieldOptions: ReturnType<
    typeof useSitioEsquemaEditorCardModel
  >["metadataFieldOptions"];
  swap: ReturnType<typeof useSitioEsquemaEditorCardModel>["swap"];
  fields: ReturnType<typeof useSitioEsquemaEditorCardModel>["fields"];
  remove: ReturnType<typeof useSitioEsquemaEditorCardModel>["remove"];
}

export function SitioEsquemaEditorCardSelect({
  fieldItem,
  form,
  idx,
  tipo,
  metadataFieldOptions,
  swap,
  fields,
  remove,
}: SitioEsquemaEditorCardSelectProps) {
  return (
    <div
      key={fieldItem.id}
      className="grid items-end gap-2.5 rounded-lg border border-border/75 bg-muted/15 p-3 lg:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <FormField label="Tipo">
        <Controller
          control={form.control}
          name={`segmentos.${idx}.tipo`}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="h-9 w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PREFIJO_FIJO" className="text-xs">
                  Prefijo fijo
                </SelectItem>
                <SelectItem value="METADATO" className="text-xs">
                  Metadato
                </SelectItem>
                <SelectItem value="GESTION" className="text-xs">
                  Gestión (año)
                </SelectItem>
                <SelectItem value="CORRELATIVO" className="text-xs">
                  Correlativo
                </SelectItem>
                <SelectItem value="REVISION" className="text-xs">
                  Revisión
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField label="Etiqueta">
        <Input
          {...form.register(`segmentos.${idx}.etiqueta`)}
          className="h-9 text-xs"
        />
      </FormField>

      {tipo === "PREFIJO_FIJO" ? (
        <FormField label="Valor fijo">
          <Input
            {...form.register(`segmentos.${idx}.valorFijo`)}
            placeholder="Ej. EC"
            className="h-9 font-mono text-xs uppercase"
          />
        </FormField>
      ) : tipo === "METADATO" ? (
        <FormField label="Campo metadato">
          <Controller
            control={form.control}
            name={`segmentos.${idx}.campoClave`}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue placeholder="Seleccionar campo..." />
                </SelectTrigger>
                <SelectContent>
                  {metadataFieldOptions.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      ) : (
        <div className="flex h-9 items-center text-xs text-muted-foreground">
          {tipo === "CORRELATIVO"
            ? "Secuencia automática"
            : tipo === "GESTION"
              ? "Año automático"
              : "Revisión automática"}
        </div>
      )}

      <div className="flex h-9 items-center gap-1.5">
        {(tipo === "METADATO" || tipo === "GESTION") && (
          <Controller
            control={form.control}
            name={`segmentos.${idx}.usaEnCorrelativo`}
            render={({ field }) => (
              <label className="mr-1 flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                />
                <span>Numera aparte</span>
              </label>
            )}
          />
        )}
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7"
          disabled={idx === 0}
          onClick={() => swap(idx, idx - 1)}
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7"
          disabled={idx === fields.length - 1}
          onClick={() => swap(idx, idx + 1)}
        >
          <ArrowDown className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={fields.length <= 1}
          onClick={() => remove(idx)}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
