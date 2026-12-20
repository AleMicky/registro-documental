import { Loader2 } from "lucide-react";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    description?: string;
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
    description?: string;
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
  const [name, setName] = useState(initialName);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setLocalError("El nombre de la carpeta es obligatorio.");
      return;
    }

    onSubmit({
      name: cleanName,
      title: title.trim() || undefined,
      description: description.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || errorMessage) && (
        <ErrorAlert message={localError ?? errorMessage ?? ""} />
      )}

      <div className="space-y-1.5">
        <Label htmlFor="repo-folder-name">Nombre *</Label>
        <Input
          id="repo-folder-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Contratos 2026"
          maxLength={200}
          disabled={isSubmitting}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="repo-folder-title">Título (opcional)</Label>
        <Input
          id="repo-folder-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título descriptivo en Alfresco"
          maxLength={255}
          disabled={isSubmitting}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="repo-folder-desc">Descripción (opcional)</Label>
        <Input
          id="repo-folder-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Notas sobre el uso de esta carpeta"
          maxLength={500}
          disabled={isSubmitting}
        />
      </div>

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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Nueva subcarpeta" : "Renombrar carpeta"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? `Crear carpeta dentro de: ${parentLabel ?? "carpeta seleccionada"}`
              : "Actualiza el nombre y metadatos de la carpeta en Alfresco."}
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
