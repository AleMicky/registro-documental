import { Controller, type UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";
import { FiltroSelect } from "./FiltroSelect";

interface BusquedaFiltrosProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  opciones: BusquedaOpciones;
}

const INPUT_CLASS = "h-8 bg-background text-xs md:text-xs";

export function BusquedaFiltros({ form, opciones }: BusquedaFiltrosProps) {
  const { control, register, formState } = form;

  return (
    <div
      id="busqueda-filtros"
      className="grid gap-2.5 border-t border-border/60 pt-2.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <FiltroSelect control={control} name="tipoDocumental" label="Tipo documental" allLabel="Todos" options={opciones.tipos} />
      <FiltroSelect control={control} name="expedienteId" label="Proyecto / Expediente" allLabel="Todos" options={opciones.expedientes} />
      <FiltroSelect control={control} name="especialidadCodigo" label="Especialidad" allLabel="Todas" options={opciones.especialidades} />
      <FiltroSelect control={control} name="etapaCodigo" label="Etapa" allLabel="Todas" options={opciones.etapas} />
      <FiltroSelect control={control} name="estado" label="Estado" allLabel="Todos" options={opciones.estados} />
      <FiltroSelect control={control} name="confidencialidad" label="Confidencialidad" allLabel="Todas" options={opciones.niveles} />

      <FormField label="Palabra clave o sinónimo" htmlFor="filtro-palabraClave" compact>
        <Input id="filtro-palabraClave" className={INPUT_CLASS} {...register("palabraClave")} />
      </FormField>
      <FormField label="Revisión" htmlFor="filtro-revision" error={formState.errors.revision?.message} compact>
        <Input id="filtro-revision" className={INPUT_CLASS} {...register("revision")} />
      </FormField>
      <FormField label="Fecha del documento: desde" htmlFor="filtro-fechaDesde" compact>
        <Input id="filtro-fechaDesde" type="date" className={INPUT_CLASS} {...register("fechaDesde")} />
      </FormField>
      <FormField label="Fecha del documento: hasta" htmlFor="filtro-fechaHasta" error={formState.errors.fechaHasta?.message} compact>
        <Input id="filtro-fechaHasta" type="date" className={INPUT_CLASS} {...register("fechaHasta")} />
      </FormField>

      <label className="flex h-8 cursor-pointer items-center gap-2 self-end rounded-md border border-border/80 bg-background px-2.5 text-xs">
        <Controller
          control={control}
          name="soloVigentes"
          render={({ field }) => (
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
        <span>Solo vigentes</span>
      </label>
    </div>
  );
}
