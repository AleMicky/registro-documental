import { FileType } from "lucide-react";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useUpdateTipoDocumentalMutation } from "../hooks/useTiposDocumentales";
import type { TipoDocumentalFormValues } from "../schemas/tipos-documentales.schema";
import type {
  CatTipoDocumental,
  DisposicionFinal,
} from "../types/tipos-documentales.types";
import { CatalogStatusBadge } from "./CatalogosUi";
import { TipoDocumentalForm } from "./TipoDocumentalForm";

interface TipoConfigSheetProps {
  tipo: CatTipoDocumental | null;
  onClose: () => void;
}

export function TipoConfigSheet({ tipo, onClose }: TipoConfigSheetProps) {
  const [tipoError, setTipoError] = useState<string | null>(null);
  const updateTipoMutation = useUpdateTipoDocumentalMutation();

  const handleTipoSubmit = (values: TipoDocumentalFormValues) => {
    if (!tipo) return;
    setTipoError(null);
    const plazo = values.plazoRetencionAnios
      ? Number(values.plazoRetencionAnios)
      : null;
    const disposicion: DisposicionFinal | null =
      values.disposicionFinal === "NONE" ? null : values.disposicionFinal;

    updateTipoMutation.mutate(
      {
        id: tipo.id,
        payload: {
          nombre: values.nombre,
          prefijoCodigo: values.prefijoCodigo
            ? values.prefijoCodigo.toUpperCase()
            : "",
          descripcion: values.descripcion,
          sinonimos: values.sinonimos,
          plazoRetencionAnios: plazo,
          disposicionFinal: disposicion,
          activo: values.activo,
        },
      },
      {
        onSuccess: () => {
          toast.success("Tipo actualizado", values.nombre);
          onClose();
        },
        onError: (err) => setTipoError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <Sheet
      open={Boolean(tipo)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setTipoError(null);
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        className="flex w-[95vw] flex-col gap-0 p-0 sm:max-w-xl"
      >
        {tipo && (
          <>
            <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
              <div className="flex items-start gap-2.5">
                <div
                  className={
                    tipo.activo
                      ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400"
                      : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                  }
                >
                  <FileType className="size-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SheetTitle className="text-base">{tipo.nombre}</SheetTitle>
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                      {tipo.codigo}
                    </code>
                    <CatalogStatusBadge active={tipo.activo} />
                  </div>
                  <SheetDescription className="text-xs">
                    {tipo.descripcion ||
                      "Configura los datos generales y política de retención para este tipo documental."}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <TipoDocumentalForm
                key={`${tipo.id}-${tipo.updatedAt}`}
                tipo={tipo}
                isSubmitting={updateTipoMutation.isPending}
                errorMessage={tipoError}
                inDialog={false}
                onSubmit={handleTipoSubmit}
              />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
