import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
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
import {
  type RepoFolderFormValues,
  repoFolderSchema,
} from "../schemas/nodos.schema";

interface FolderFormDialogProps {
  open: boolean;
  mode: "create" | "edit";
  parentLabel?: string;
  initialName?: string;
  initialTitle?: string;
  initialDescription?: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    title?: string;
    description: string;
  }) => void;
}

interface FolderFormBodyProps {
  mode: "create" | "edit";
  initialName: string;
  initialTitle: string;
  initialDescription: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    title?: string;
    description: string;
  }) => void;
}

function FolderFormBody({
  mode,
  initialName,
  initialTitle,
  initialDescription,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: FolderFormBodyProps) {
  const form = useForm<RepoFolderFormValues>({
    resolver: zodResolver(repoFolderSchema),
    defaultValues: {
      name: initialName,
      title: initialTitle,
      description: initialDescription,
    },
  });

  const handleSubmit = (values: RepoFolderFormValues) => {
    onSubmit({
      name: values.name,
      // Al editar, vacío significa quitar el título.
      title: mode === "edit" ? values.title : values.title || undefined,
      description: values.description,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormField
        label="Nombre"
        htmlFor="repo-folder-name"
        required
        error={form.formState.errors.name?.message}
      >
        <Input
          id="repo-folder-name"
          placeholder="Ej. Contratos 2026"
          maxLength={200}
          disabled={isSubmitting}
          {...form.register("name")}
        />
      </FormField>

      <FormField
        label="Título (opcional)"
        htmlFor="repo-folder-title"
        error={form.formState.errors.title?.message}
      >
        <Input
          id="repo-folder-title"
          placeholder="Título descriptivo en Alfresco"
          maxLength={255}
          disabled={isSubmitting}
          {...form.register("title")}
        />
      </FormField>

      <FormField
        label="Descripción"
        htmlFor="repo-folder-desc"
        required
        error={form.formState.errors.description?.message}
      >
        <Input
          id="repo-folder-desc"
          placeholder="Ej. Contratos firmados durante la gestión 2026"
          maxLength={500}
          disabled={isSubmitting}
          {...form.register("description")}
        />
      </FormField>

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
          {mode === "create" ? "Crear carpeta" : "Guardar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FolderFormDialog({
  open,
  mode,
  parentLabel,
  initialName = "",
  initialTitle = "",
  initialDescription = "",
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: FolderFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nueva subcarpeta" : "Editar carpeta"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? `Crear carpeta dentro de: ${parentLabel ?? "carpeta seleccionada"}`
              : "Actualiza el nombre y la descripción de la carpeta."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FolderFormBody
            key={`${mode}-${initialName}`}
            mode={mode}
            initialName={initialName}
            initialTitle={initialTitle}
            initialDescription={initialDescription}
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
