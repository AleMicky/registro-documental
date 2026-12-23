import { Calendar, RotateCcw, Search, X } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { AUDITORIA_RECURSO_TIPOS } from "@/modules/auditoria/schemas/auditoria.schema";
import {
  formatAccionLabel,
  formatRecursoTipoLabel,
  getAccionVisual,
} from "@/modules/auditoria/utils/auditoria.display";
import {
  ALL_VALUE,
  DATE_PRESETS,
} from "@/modules/auditoria/components/auditoria-page/AuditoriaPage.shared";
import { useAuditoriaPageState } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageState";
import { useAuditoriaPageActions } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageActions";

interface AuditoriaSelectProps {
  form: ReturnType<typeof useAuditoriaPageState>["form"];
  handleFilterSubmit: ReturnType<
    typeof useAuditoriaPageState
  >["handleFilterSubmit"];
  currentUsuario: ReturnType<typeof useAuditoriaPageState>["currentUsuario"];
  removeSingleFilter: ReturnType<
    typeof useAuditoriaPageState
  >["removeSingleFilter"];
  handleRecursoChange: ReturnType<
    typeof useAuditoriaPageState
  >["handleRecursoChange"];
  handleAccionChange: ReturnType<
    typeof useAuditoriaPageState
  >["handleAccionChange"];
  availableAcciones: ReturnType<
    typeof useAuditoriaPageState
  >["availableAcciones"];
  activeDatePreset: ReturnType<
    typeof useAuditoriaPageState
  >["activeDatePreset"];
  handleDatePreset: ReturnType<
    typeof useAuditoriaPageState
  >["handleDatePreset"];
  hasAnyFilterOrInput: ReturnType<
    typeof useAuditoriaPageActions
  >["hasAnyFilterOrInput"];
  handleReset: ReturnType<typeof useAuditoriaPageState>["handleReset"];
}

export function AuditoriaSelect({
  form,
  handleFilterSubmit,
  currentUsuario,
  removeSingleFilter,
  handleRecursoChange,
  handleAccionChange,
  availableAcciones,
  activeDatePreset,
  handleDatePreset,
  hasAnyFilterOrInput,
  handleReset,
}: AuditoriaSelectProps) {
  return (
    <form
      onSubmit={form.handleSubmit(handleFilterSubmit)}
      className="space-y-2"
      noValidate
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Usuario */}
        <div className="relative min-w-[160px] flex-1 sm:max-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Usuario..."
            aria-label="Filtrar por usuario"
            className="h-8 bg-background pl-8 pr-7 text-xs md:text-xs"
            {...form.register("usuario")}
          />
          {currentUsuario && (
            <button
              type="button"
              onClick={() => removeSingleFilter("usuario")}
              aria-label="Limpiar usuario"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* Recurso */}
        <Controller
          control={form.control}
          name="recursoTipo"
          render={({ field }) => (
            <Select value={field.value} onValueChange={handleRecursoChange}>
              <SelectTrigger
                size="sm"
                aria-label="Filtrar por recurso"
                className="h-8 w-full bg-background text-xs sm:w-[155px]"
              >
                <SelectValue placeholder="Recurso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE} className="text-xs">
                  Todos los recursos
                </SelectItem>
                {AUDITORIA_RECURSO_TIPOS.map((tipo) => (
                  <SelectItem key={tipo} value={tipo} className="text-xs">
                    {formatRecursoTipoLabel(tipo)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />

        {/* Acción */}
        <Controller
          control={form.control}
          name="accion"
          render={({ field }) => (
            <Select value={field.value} onValueChange={handleAccionChange}>
              <SelectTrigger
                size="sm"
                aria-label="Filtrar por acción"
                className="h-8 w-full bg-background text-xs sm:w-[205px]"
              >
                <SelectValue placeholder="Acción" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value={ALL_VALUE} className="text-xs">
                  Todas las acciones
                </SelectItem>
                {availableAcciones.map((acc) => {
                  const visual = getAccionVisual(acc);
                  return (
                    <SelectItem key={acc} value={acc} className="text-xs">
                      <span className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            visual.dotClassName,
                          )}
                        />
                        {formatAccionLabel(acc)}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          )}
        />

        {/* Rango de fechas inline */}
        <div className="flex h-8 items-center gap-1 rounded-md border border-input bg-background px-2 shadow-xs">
          <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            id="aud-desde"
            type="date"
            aria-label="Fecha desde"
            title="Fecha desde"
            className="w-[108px] bg-transparent text-xs text-foreground outline-none dark:[color-scheme:dark]"
            {...form.register("desde")}
          />
          <span className="text-xs text-muted-foreground">–</span>
          <input
            id="aud-hasta"
            type="date"
            aria-label="Fecha hasta"
            title="Fecha hasta"
            className="w-[108px] bg-transparent text-xs text-foreground outline-none dark:[color-scheme:dark]"
            {...form.register("hasta")}
          />
        </div>

        {/* Presets rápidos de fecha */}
        <div className="inline-flex h-8 items-center rounded-md border border-input bg-background p-0.5">
          {DATE_PRESETS.map((preset) => {
            const isActive = activeDatePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleDatePreset(preset.id)}
                className={cn(
                  "h-full rounded-sm px-2 text-[11px] font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Botones de acción */}
        <div className="ml-auto flex items-center gap-1.5">
          <Button type="submit" size="sm" className="h-8 gap-1 px-2.5 text-xs">
            <Search className="size-3.5" />
            Filtrar
          </Button>

          {hasAnyFilterOrInput && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleReset}
              title="Limpiar filtros"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden md:inline">Limpiar</span>
            </Button>
          )}
        </div>
      </div>

      {form.formState.errors.hasta?.message && (
        <p className="text-[11px] text-destructive">
          {form.formState.errors.hasta.message}
        </p>
      )}
    </form>
  );
}
