import { Loader2, Plus } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type CamposLoteModelParams,
  useCamposLoteModel,
} from "@/modules/catalogos/hooks/campos-lote/useCamposLoteModel";
import { useSeccionesCampoQuery } from "@/modules/catalogos/hooks/useSeccionesCampo";
import {
  CAMPO_GRUPOS,
  etiquetaSeccion,
  SIN_SECCION,
} from "../campo-metadato-form-dialog/campoDatosBase";
import { CamposLoteExcel } from "./CamposLoteExcel";
import { CamposLoteFilaRow, LOTE_GRID } from "./CamposLoteFilaRow";
import { nuevaFila } from "./camposLote.shared";

export function CamposLoteDialog(props: CamposLoteModelParams) {
  const model = useCamposLoteModel(props);
  const { form, fields, total, fallos, isPending } = model;
  const seccionesQuery = useSeccionesCampoQuery(props.siteId);
  const secciones = [
    { value: SIN_SECCION, label: "Sin sección" },
    ...[
      ...new Set([
        ...CAMPO_GRUPOS.map((g) => g.value as string),
        ...(seccionesQuery.data ?? []).map((s) => s.nombre),
      ]),
    ]
      .filter((value) => value !== SIN_SECCION)
      .map((value) => ({ value, label: etiquetaSeccion(value) })),
  ];
  const errorGeneral = form.formState.errors.filas?.root?.message;

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !isPending) props.onClose();
      }}
    >
      <DialogContent
        className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-3 rounded-none p-3 sm:h-[90dvh] sm:max-h-[90dvh] sm:w-[95vw] sm:max-w-6xl sm:rounded-lg sm:p-6"
        // Un clic fuera o Escape no deben borrar lo ya escrito.
        onInteractOutside={(e) => total > 0 && e.preventDefault()}
        onEscapeKeyDown={(e) => total > 0 && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Agregar varios campos</DialogTitle>
          <DialogDescription>
            Escriba un nombre y presione Enter, pegue una lista (un nombre por
            línea) o importe un Excel.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={model.onSubmit}
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-3"
          noValidate
        >
          {fallos.length > 0 && <ErrorAlert message={fallos.join(" · ")} />}

          <CamposLoteExcel
            secciones={secciones}
            disabled={isPending || seccionesQuery.isLoading}
            onImportar={model.handleImportar}
          />

          <div
            className={`${LOTE_GRID} hidden text-xs font-medium text-muted-foreground md:grid`}
          >
            <span>Nombre del campo</span>
            <span>Tipo</span>
            <span>Sección</span>
            <span className="text-center">Oblig.</span>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-0.5 md:space-y-2">
            {fields.map((field, index) => (
              <CamposLoteFilaRow
                key={field.id}
                model={model}
                index={index}
                secciones={secciones}
              />
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 self-start text-xs"
            disabled={isPending}
            onClick={() => model.append(nuevaFila())}
          >
            <Plus className="size-3.5" />
            Agregar fila
          </Button>

          {errorGeneral && (
            <p className="text-xs text-destructive">{errorGeneral}</p>
          )}

          <DialogFooter className="shrink-0 items-center border-t border-border/70 pt-3">
            <p className="text-xs sm:mr-auto text-muted-foreground tabular-nums">
              {total} campo(s)
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={props.onClose}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="gap-1.5"
              disabled={isPending || model.paramsLoading || total === 0}
            >
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              Crear {total} campo(s)
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
