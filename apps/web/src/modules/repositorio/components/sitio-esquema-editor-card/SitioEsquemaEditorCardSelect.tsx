import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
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
    usarNombre: boolean;
    formatoFecha: "AAAA" | "AA" | "AAMM" | "AAAAMMDD";
    usaEnCorrelativo: boolean;
    obligatorio: boolean;
  } & Record<"id", string> & { disabled?: boolean | undefined };
  form: ReturnType<typeof useSitioEsquemaEditorCardModel>["form"];
  idx: number;
  tipo: "PREFIJO_FIJO" | "METADATO" | "GESTION" | "CORRELATIVO" | "REVISION";
  metadataFieldOptions: ReturnType<
    typeof useSitioEsquemaEditorCardModel
  >["metadataFieldOptions"];
  clavesConOpciones: Set<string>;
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
  clavesConOpciones,
  swap,
  fields,
  remove,
}: SitioEsquemaEditorCardSelectProps) {
  const campoClave = useWatch({
    control: form.control,
    name: `segmentos.${idx}.campoClave`,
  });

  return (
    <div
      key={fieldItem.id}
      className="grid items-center gap-2 px-2 py-1.5 sm:grid-cols-[130px_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <Controller
        control={form.control}
        name={`segmentos.${idx}.tipo`}
        render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger aria-label="Tipo" className="h-8 w-full text-xs">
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
                Fecha / año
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

      <Input
        {...form.register(`segmentos.${idx}.etiqueta`)}
        aria-label="Etiqueta"
        className="h-8 text-xs"
      />

      {tipo === "PREFIJO_FIJO" ? (
        <Input
          {...form.register(`segmentos.${idx}.valorFijo`)}
          placeholder="Ej. EC"
          aria-label="Valor fijo"
          className="h-8 font-mono text-xs uppercase"
        />
      ) : tipo === "METADATO" ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <Controller
              control={form.control}
              name={`segmentos.${idx}.campoClave`}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    aria-label="Campo metadato"
                    className="h-8 w-full text-xs"
                  >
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
          </div>
          {clavesConOpciones.has(campoClave) && (
            <Controller
              control={form.control}
              name={`segmentos.${idx}.usarNombre`}
              render={({ field }) => (
                <Select
                  value={field.value ? "nombre" : "codigo"}
                  onValueChange={(v) => field.onChange(v === "nombre")}
                >
                  <SelectTrigger
                    aria-label="Usar código o nombre"
                    className="h-8 w-28 shrink-0 text-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="codigo" className="text-xs">
                      Código
                    </SelectItem>
                    <SelectItem value="nombre" className="text-xs">
                      Nombre
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </div>
      ) : tipo === "GESTION" ? (
        <Controller
          control={form.control}
          name={`segmentos.${idx}.formatoFecha`}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                aria-label="Formato de fecha"
                className="h-8 w-full text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  ["AAAA", "Año (2026)"],
                  ["AA", "Año corto (26)"],
                  ["AAMM", "Año y mes (2612)"],
                  ["AAAAMMDD", "Fecha (20261227)"],
                ].map(([value, label]) => (
                  <SelectItem key={value} value={value} className="text-xs">
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      ) : (
        <div className="flex h-8 items-center text-xs text-muted-foreground">
          {tipo === "CORRELATIVO"
            ? "Secuencia automática"
            : "Revisión automática"}
        </div>
      )}

      <div className="flex h-8 items-center justify-end gap-1 sm:min-w-72">
        {tipo === "METADATO" && (
          <Controller
            control={form.control}
            name={`segmentos.${idx}.obligatorio`}
            render={({ field }) => (
              <label
                className="mr-1 flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground"
                title="Si está vacío, el segmento se omite del código."
              >
                <Checkbox
                  checked={!field.value}
                  onCheckedChange={(v) => field.onChange(v !== true)}
                />
                <span>Opcional</span>
              </label>
            )}
          />
        )}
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
          aria-label="Subir"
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
          aria-label="Bajar"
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
          aria-label="Quitar"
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
