import { zodResolver } from "@hookform/resolvers/zod";
import { FolderInput, Loader2 } from "lucide-react";
import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import type { Expediente } from "@/modules/expedientes";
import { useCarpetaDeArchivo } from "../hooks/useCarpetaDeArchivo";
import {
  type MoveDocumentoFormValues,
  moveDocumentoSchema,
} from "../schemas";
import type {
  Documento,
  MoveDocumentoPayload,
  SelectedSpaceFolder,
} from "../types";
import { SelectorCarpetaDestino } from "./SelectorCarpetaDestino";

interface MoveDocumentoDialogProps {
  documento: Documento | null;
  /** Carpeta ya elegida, p. ej. al soltar el documento sobre ella. */
  destinoInicial?: SelectedSpaceFolder | null;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: MoveDocumentoPayload) => void;
}

function MoveFormBody({
  documento,
  destinoInicial,
  expedientes,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  documento: Documento;
  destinoInicial: SelectedSpaceFolder | null;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: MoveDocumentoPayload) => void;
}) {
  const form = useForm<MoveDocumentoFormValues>({
    resolver: zodResolver(moveDocumentoSchema),
    defaultValues: {
      destinationType: "folder",
      expedienteId: "",
      targetFolderId: destinoInicial?.folderId ?? "",
    },
  });

  const destinationType = useWatch({
    control: form.control,
    name: "destinationType",
  });

  const availableExpedientes = expedientes.filter(
    (exp) => exp.id !== documento.expedienteId && Boolean(exp.alfrescoFolderId),
  );

  const actual = useCarpetaDeArchivo(documento.alfrescoNodeId);
  const [destino, setDestino] = useState(destinoInicial);
  const permisos = useAlfrescoFolderPermissions(
    destino?.folderId ?? null,
    destino?.siteId,
  );
  const carpetaNoValida =
    destinationType === "folder" &&
    destino !== null &&
    (destino.folderId === actual?.folderId || !permisos.data?.canUpload);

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
        <div className="mt-0.5 break-words text-muted-foreground">
          Ubicación actual:{" "}
          {actual?.displayPath ?? documento.alfrescoPath ?? "—"}
        </div>
      </div>

      {availableExpedientes.length > 0 && (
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
                    field.value === "folder"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => {
                    field.onChange("folder");
                    form.clearErrors();
                  }}
                >
                  Carpeta
                </button>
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
              </div>
            )}
          />
        </FormField>
      )}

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
          label="Carpeta destino"
          required
          error={form.formState.errors.targetFolderId?.message}
        >
          <SelectorCarpetaDestino
            actual={actual}
            destino={destino}
            onChange={(carpeta) => {
              setDestino(carpeta);
              form.setValue("targetFolderId", carpeta.folderId, {
                shouldValidate: true,
              });
            }}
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
        <Button type="submit" disabled={isSubmitting || carpetaNoValida}>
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
  destinoInicial = null,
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
            Elige en qué carpeta quedará el archivo. Conserva su ficha, código
            y versiones.
          </DialogDescription>
        </DialogHeader>

        {documento && (
          <MoveFormBody
            key={documento.id}
            documento={documento}
            destinoInicial={destinoInicial}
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
