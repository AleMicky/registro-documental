import { Loader2, RotateCcw, Search, X } from "lucide-react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useEspecialidadesQuery } from "@/modules/catalogos/hooks/useEspecialidades";
import { useEtapasQuery } from "@/modules/catalogos/hooks/useEtapas";
import {
  type BuscarDocumentosFormValues,
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADOS,
  TIPOS_DOCUMENTALES,
} from "@/modules/documentos";
import type { Expediente } from "@/modules/expedientes";
import { ALL_VALUE } from "../constants/busqueda.constants";

interface BusquedaSearchBarProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  catalogTipos: CatTipoDocumental[];
  expedientes: Expediente[];
  isFetching: boolean;
  hasAnyInput: boolean;
  onSubmit: (values: BuscarDocumentosFormValues) => void;
  onReset: () => void;
}

export function BusquedaSearchBar({
  form,
  catalogTipos,
  expedientes,
  isFetching,
  hasAnyInput,
  onSubmit,
  onReset,
}: BusquedaSearchBarProps) {
  const currentQuery = useWatch({ control: form.control, name: "q" }) ?? "";
  const especialidadesQuery = useEspecialidadesQuery(true);
  const etapasQuery = useEtapasQuery(true);

  return (
    <div className="border-b border-border/70 bg-muted/20 px-3 py-2.5">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-2"
        noValidate
      >
        {/* Fila principal: búsqueda full-text + acciones */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar texto en documentos"
              className="h-8 bg-background pl-8 pr-7 text-xs md:text-xs"
              placeholder="Buscar contenido en PDFs, Word, OCR, código o título..."
              {...form.register("q")}
            />
            {currentQuery && (
              <button
                type="button"
                onClick={() => form.setValue("q", "")}
                aria-label="Limpiar texto de búsqueda"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          <Button
            type="submit"
            size="sm"
            className="h-8 gap-1.5 px-3 text-xs"
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Search className="size-3.5" />
            )}
            Buscar
          </Button>

          {hasAnyInput && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={onReset}
              title="Limpiar búsqueda y filtros"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Limpiar</span>
            </Button>
          )}
        </div>

        {/* Fila compacta de filtros de ficha documental */}
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
          <Controller
            control={form.control}
            name="tipoDocumental"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por tipo documental"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Tipo documental" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Tipo: Todos
                  </SelectItem>
                  {catalogTipos.length > 0
                    ? catalogTipos.map((t) => (
                        <SelectItem
                          key={t.id}
                          value={t.codigo}
                          className="text-xs"
                        >
                          {t.nombre}
                        </SelectItem>
                      ))
                    : TIPOS_DOCUMENTALES.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs">
                          {t}
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            )}
          />

          <Controller
            control={form.control}
            name="confidencialidad"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por confidencialidad"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Confidencialidad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Confidencialidad: Todas
                  </SelectItem>
                  {DOCUMENTO_CONFIDENCIALIDADES.map((c) => (
                    <SelectItem key={c} value={c} className="text-xs">
                      {DOCUMENTO_CONFIDENCIALIDAD_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <Controller
            control={form.control}
            name="estado"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por estado"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Estado: Todos
                  </SelectItem>
                  {DOCUMENTO_ESTADOS.map((e) => (
                    <SelectItem key={e} value={e} className="text-xs">
                      {DOCUMENTO_ESTADO_LABELS[e]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <Controller
            control={form.control}
            name="expedienteId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por expediente"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Proyecto / Expediente" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Proyecto: Todos
                  </SelectItem>
                  {expedientes.map((exp) => (
                    <SelectItem key={exp.id} value={exp.id} className="text-xs">
                      {exp.codigo} — {exp.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {/* Segunda fila: Especialidad, Etapa, Palabra clave (con sinónimos) y Solo vigentes */}
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
          <Controller
            control={form.control}
            name="especialidadCodigo"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por especialidad"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Especialidad" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Especialidad: Todas
                  </SelectItem>
                  {(especialidadesQuery.data ?? []).map((esp) => (
                    <SelectItem key={esp.id} value={esp.codigo} className="text-xs">
                      {esp.codigo} — {esp.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <Controller
            control={form.control}
            name="etapaCodigo"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  size="sm"
                  aria-label="Filtrar por etapa"
                  className="h-8 w-full bg-background text-xs"
                >
                  <SelectValue placeholder="Etapa" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value={ALL_VALUE} className="text-xs">
                    Etapa: Todas
                  </SelectItem>
                  {(etapasQuery.data ?? []).map((et) => (
                    <SelectItem key={et.id} value={et.codigo} className="text-xs">
                      {et.codigo} — {et.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <Input
            aria-label="Filtrar por palabra clave o sinónimo"
            className="h-8 bg-background text-xs md:text-xs"
            placeholder="Palabra clave o sinónimo..."
            {...form.register("palabraClave")}
          />

          <label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border/80 bg-background px-2.5 text-xs">
            <Controller
              control={form.control}
              name="soloVigentes"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <span>Solo vigentes</span>
          </label>
        </div>
      </form>
    </div>
  );
}
