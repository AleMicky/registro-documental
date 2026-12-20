import { zodResolver } from "@hookform/resolvers/zod";
import { FolderInput, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Expediente } from "@/modules/expedientes";
import {
  type MoveDocumentoFormValues,
  moveDocumentoSchema,
} from "../schemas/documento.schema";
import type { Documento, MoveDocumentoPayload } from "../types/documento.types";

interface MoveDocumentoDialogProps {
  documento: Documento | null;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: MoveDocumentoPayload) => void;
}

function MoveFormBody({
  documento,
  expedientes,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  documento: Documento;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: MoveDocumentoPayload) => void;
}) {
  const form = useForm<MoveDocumentoFormValues>({
    resolver: zodResolver(moveDocumentoSchema),
    defaultValues: {
      destinationType: "expediente",
      expedienteId: "",
      targetFolderId: "",
    },
  });

  const destinationType = useWatch({
    control: form.control,
    name: "destinationType",
  });

  const availableExpedientes = expedientes.filter(
    (exp) => exp.id !== documento.expedienteId && Boolean(exp.alfrescoFolderId),
  );

  const handleSubmit = (values: MoveDocumentoFormValues) => {
    if (values.destinationType === "expediente") {
      onSubmit(documento.id, { expedienteId: values.expedienteId });
    } else {
      onSubmit(documento.id, { targetFolderId: values.targetFolderId });
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="rounded-md border bg-muted/30 p-3 text-xs">
        <div className="font-medium text-foreground">{documento.titulo}</div>
        <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
          Ubicación actual: {documento.alfrescoPath ?? documento.alfrescoNodeId}
        </div>
      </div>

      <FormField label="Tipo de destino">
        <Controller
          control={form.control}
          name="destinationType"
          render={({ field }) => (
            <div className="grid grid-cols-2 rounded-md border bg-background p-0.5">
              <button
                type="button"
                className={cn(
                  "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  field.value === "expediente"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => {
                  field.onChange("expediente");
                  form.clearErrors();
                }}
              >
                Expediente
              </button>
              <button
                type="button"
                className={cn(
                  "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  field.value === "folder"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => {
                  field.onChange("folder");
                  form.clearErrors();
                }}
              >
                Carpeta de Alfresco (ID)
              </button>
            </div>
          )}
        />
      </FormField>

      {destinationType === "expediente" ? (
        <FormField
          label="Expediente destino"
          required
          error={form.formState.errors.expedienteId?.message}
        >
          <Controller
            control={form.control}
            name="expedienteId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting || availableExpedientes.length === 0}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      availableExpedientes.length === 0
                        ? "No hay otros expedientes disponibles"
                        : "Seleccionar expediente..."
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableExpedientes.map((exp) => (
                    <SelectItem key={exp.id} value={exp.id}>
                      {exp.codigo} — {exp.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      ) : (
        <FormField
          label="ID de carpeta destino en Alfresco"
          htmlFor="move-folder-id"
          required
          hint="UUID de la carpeta destino (puedes copiarlo desde Repositorio → Carpetas y Permisos)."
          error={
            form.formState.errors.targetFolderId?.message ??
            form.formState.errors.expedienteId?.message
          }
        >
          <Input
            id="move-folder-id"
            placeholder="Ej. 8f2105b4-daaf-4874-9e8a-2152569d109b"
            disabled={isSubmitting}
            {...form.register("targetFolderId")}
          />
        </FormField>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <FolderInput className="mr-2 size-4" />
          )}
          Mover documento
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MoveDocumentoDialog({
  documento,
  expedientes,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: MoveDocumentoDialogProps) {
  return (
    <Dialog
      open={Boolean(documento)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Mover documento</DialogTitle>
          <DialogDescription>
            Reubica el archivo dentro de Alfresco y actualiza su ruta y
            expediente asociado en la base de datos.
          </DialogDescription>
        </DialogHeader>

        {documento && (
          <MoveFormBody
            key={documento.id}
            documento={documento}
            expedientes={expedientes}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
