import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common";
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
  type UploadVersionFormValues,
  uploadVersionSchema,
} from "../schemas/documento.schema";
import type { Documento, UploadVersionPayload } from "../types/documento.types";

interface UploadVersionDialogProps {
  documento: Documento | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (id: string, payload: UploadVersionPayload) => void;
}

export function UploadVersionDialog({
  documento,
  isSubmitting,
  onClose,
  onSubmit,
}: UploadVersionDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const form = useForm<UploadVersionFormValues>({
    resolver: zodResolver(uploadVersionSchema),
    defaultValues: {
      comment: "",
      majorVersion: false,
    },
  });

  useEffect(() => {
    if (documento) {
      form.reset({ comment: "", majorVersion: false });
    }
  }, [documento, form]);

  const handleClose = () => {
    setSelectedFile(null);
    setFileError(null);
    onClose();
  };

  const handleFormSubmit = (values: UploadVersionFormValues) => {
    if (!documento) return;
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
    <Dialog
      open={Boolean(documento)}
      onOpenChange={(open) => {
        if (!open) handleClose();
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

        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Archivo actualizado"
            htmlFor="ver-file"
            required
            error={fileError ?? undefined}
          >
            <Input
              id="ver-file"
              type="file"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setFileError(null);
              }}
            />
          </FormField>

          <FormField label="Comentario de versión" htmlFor="ver-comment">
            <Input
              id="ver-comment"
              placeholder="Ej. Versión firmada digitalmente"
              {...form.register("comment")}
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              {...form.register("majorVersion")}
              className="size-4 rounded border-input"
            />
            <span>Incrementar versión mayor (ej. 1.0 → 2.0)</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Subir versión
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
