import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Expediente } from "@/modules/expedientes";
import {
  TIPOS_DOCUMENTALES,
  type UploadDocumentoFormValues,
  uploadDocumentoSchema,
} from "../schemas/documento.schema";
import type { CreateDocumentoPayload } from "../types/documento.types";

interface UploadDocumentoDialogProps {
  open: boolean;
  defaultExpedienteId?: string;
  expedientes: Expediente[];
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateDocumentoPayload) => void;
}

export function UploadDocumentoDialog({
  open,
  defaultExpedienteId,
  expedientes,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: UploadDocumentoDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const form = useForm<UploadDocumentoFormValues>({
    resolver: zodResolver(uploadDocumentoSchema),
    defaultValues: {
      titulo: "",
      codigo: "",
      tipoDocumental: "NONE",
      expedienteId: defaultExpedienteId || "NONE",
      descripcion: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        titulo: "",
        codigo: "",
        tipoDocumental: "NONE",
        expedienteId: defaultExpedienteId || "NONE",
        descripcion: "",
      });
    }
  }, [open, defaultExpedienteId, form]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedFile(null);
      setFileError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleFormSubmit = (values: UploadDocumentoFormValues) => {
    if (!selectedFile) {
      setFileError("Seleccione un archivo para subir.");
      return;
    }

    setFileError(null);
    onSubmit({
      file: selectedFile,
      titulo: values.titulo,
      codigo: values.codigo || undefined,
      tipoDocumental:
        values.tipoDocumental && values.tipoDocumental !== "NONE"
          ? values.tipoDocumental
          : undefined,
      expedienteId:
        values.expedienteId && values.expedienteId !== "NONE"
          ? values.expedienteId
          : undefined,
      descripcion: values.descripcion || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Subir documento</DialogTitle>
          <DialogDescription>
            El archivo se almacenará en Alfresco y sus metadatos en PostgreSQL.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Archivo"
            htmlFor="doc-file"
            required
            error={fileError ?? undefined}
          >
            <Input
              id="doc-file"
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
                setFileError(null);
                if (file && !form.getValues("titulo").trim()) {
                  form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""));
                }
              }}
            />
          </FormField>

          <FormField
            label="Título"
            htmlFor="doc-titulo"
            required
            error={form.formState.errors.titulo?.message}
          >
            <Input
              id="doc-titulo"
              placeholder="Resolución Administrativa N° 045/2026"
              {...form.register("titulo")}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Código (opcional)" htmlFor="doc-codigo">
              <Input
                id="doc-codigo"
                placeholder="RES-2026-045"
                {...form.register("codigo")}
              />
            </FormField>

            <FormField label="Tipo documental">
              <Controller
                control={form.control}
                name="tipoDocumental"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "NONE"}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Sin especificar</SelectItem>
                      {TIPOS_DOCUMENTALES.map((tipo) => (
                        <SelectItem key={tipo} value={tipo}>
                          {tipo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <FormField label="Expediente (opcional)">
            <Controller
              control={form.control}
              name="expedienteId"
              render={({ field }) => (
                <Select
                  value={field.value ?? "NONE"}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sin expediente asociado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      Sin expediente asociado
                    </SelectItem>
                    {expedientes.map((exp) => (
                      <SelectItem key={exp.id} value={exp.id}>
                        {exp.codigo} — {exp.titulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Descripción (opcional)" htmlFor="doc-desc">
            <Input
              id="doc-desc"
              placeholder="Notas o resumen del documento"
              {...form.register("descripcion")}
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Subir documento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
