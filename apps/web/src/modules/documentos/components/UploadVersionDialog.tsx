import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { useFormatosPermitidos } from "@/modules/catalogos/hooks/useFormatosPermitidos";
import {
  type UploadVersionFormValues,
  uploadVersionSchema,
} from "../schemas";
import type { Documento, UploadVersionPayload } from "../types";

interface UploadVersionDialogProps {
  documento: Documento | null;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: UploadVersionPayload) => void;
}

function UploadVersionFormBody({
  documento,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  documento: Documento;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: UploadVersionPayload) => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { accept, motivoRechazo } = useFormatosPermitidos();

  const form = useForm<UploadVersionFormValues>({
    resolver: zodResolver(uploadVersionSchema),
    defaultValues: {
      comment: "",
      majorVersion: false,
    },
  });

  const handleFormSubmit = (values: UploadVersionFormValues) => {
    if (!selectedFile) {
      setFileError("Seleccione el archivo de la nueva versión.");
      return;
    }

    setFileError(null);
    onSubmit(documento.id, {
      file: selectedFile,
      majorVersion: values.majorVersion,
      comment: values.comment || undefined,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleFormSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormField
        label="Archivo actualizado"
        htmlFor="ver-file"
        required
        error={fileError ?? undefined}
      >
        <Input
          id="ver-file"
          type="file"
          accept={accept}
          disabled={isSubmitting}
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            const motivo = file && motivoRechazo(file.name);
            setSelectedFile(motivo ? null : file);
            setFileError(motivo);
          }}
        />
      </FormField>

      <FormField label="Comentario de versión" htmlFor="ver-comment">
        <Input
          id="ver-comment"
          placeholder="Ej. Versión firmada digitalmente"
          disabled={isSubmitting}
          {...form.register("comment")}
        />
      </FormField>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          disabled={isSubmitting}
          {...form.register("majorVersion")}
          className="size-4 rounded border-input"
        />
        <span>Incrementar versión mayor (ej. 1.0 → 2.0)</span>
      </label>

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
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Subir versión
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UploadVersionDialog({
  documento,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: UploadVersionDialogProps) {
  return (
    <Dialog
      open={Boolean(documento)}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva versión de {documento?.titulo}</DialogTitle>
          <DialogDescription>
            Versión actual: v{documento?.versionLabel}. El nuevo archivo se
            versionará en Alfresco.
          </DialogDescription>
        </DialogHeader>

        {documento && (
          <UploadVersionFormBody
            key={documento.id}
            documento={documento}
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
