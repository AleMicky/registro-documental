import { Loader2, Save } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { CampoMetadatoFormDialogSection } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogSection";
import { useCampoMetadatoFormDialogModel } from "@/modules/catalogos/hooks/campo-metadato-form-dialog/useCampoMetadatoFormDialogModel";
import type { CatCampoDocumentoItem } from "@/modules/catalogos/services/campos-documento.service";

interface CampoOpcionesFormProps {
  campo: CatCampoDocumentoItem;
  onSaved: () => void;
}

/** Edición de las opciones (código y valor) de un campo de selección. */
export function CampoOpcionesForm({ campo, onSaved }: CampoOpcionesFormProps) {
  const model = useCampoMetadatoFormDialogModel({
    open: true,
    campo,
    onClose: onSaved,
  });
  const { form, mutation, onSubmit } = model;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {mutation.isError && (
        <ErrorAlert message={getApiErrorMessage(mutation.error)} />
      )}
      <CampoMetadatoFormDialogSection {...model} />
      <p className="text-[11px] text-muted-foreground">
        Las opciones se comparten con todos los sitios que usan este campo.
      </p>
      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Guardar opciones
        </Button>
      </div>
    </form>
  );
}
