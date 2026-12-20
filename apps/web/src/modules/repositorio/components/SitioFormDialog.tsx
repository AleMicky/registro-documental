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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  AlfrescoSiteVisibility,
  CreateSitioPayload,
  RepositorioSitio,
  UpdateSitioPayload,
} from "../types/repositorio.types";

interface SitioFormDialogProps {
  open: boolean;
  sitio: RepositorioSitio | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCreate: (payload: CreateSitioPayload) => void;
  onUpdate: (siteId: string, payload: UpdateSitioPayload) => void;
}

function slugify(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

interface SitioFormBodyProps {
  sitio: RepositorioSitio | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCreate: (payload: CreateSitioPayload) => void;
  onUpdate: (siteId: string, payload: UpdateSitioPayload) => void;
}

function SitioFormBody({
  sitio,
  isSubmitting,
  errorMessage,
  onClose,
  onCreate,
  onUpdate,
}: SitioFormBodyProps) {
  const isEditing = Boolean(sitio);
  const [title, setTitle] = useState(sitio?.title ?? "");
  const [siteId, setSiteId] = useState(sitio?.id ?? "");
  const [idManuallyEdited, setIdManuallyEdited] = useState(isEditing);
  const [description, setDescription] = useState(sitio?.description ?? "");
  const [visibility, setVisibility] = useState<AlfrescoSiteVisibility>(
    (sitio?.visibility as AlfrescoSiteVisibility) || "PRIVATE",
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!isEditing && !idManuallyEdited) {
      setSiteId(slugify(nextTitle));
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);

    const cleanTitle = title.trim();
    const cleanId = siteId.trim();

    if (!cleanTitle) {
      setLocalError("El nombre del sitio es obligatorio.");
      return;
    }

    if (!isEditing && cleanId && !/^[a-zA-Z0-9-]+$/.test(cleanId)) {
      setLocalError(
        "El identificador (slug) solo puede contener letras, números y guiones.",
      );
      return;
    }

    if (isEditing && sitio) {
      onUpdate(sitio.id, {
        title: cleanTitle,
        description: description.trim(),
        visibility,
      });
    } else {
      onCreate({
        id: cleanId || undefined,
        title: cleanTitle,
        description: description.trim() || undefined,
        visibility,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || errorMessage) && (
        <ErrorAlert message={localError ?? errorMessage ?? ""} />
      )}

      <div className="space-y-1.5">
        <Label htmlFor="sitio-title">Nombre del sitio *</Label>
        <Input
          id="sitio-title"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Ej. Gerencia Legal"
          maxLength={150}
          disabled={isSubmitting}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sitio-id">
          Identificador corto (ID / URL){" "}
          {isEditing && (
            <span className="text-xs text-muted-foreground">(inmutable)</span>
          )}
        </Label>
        <Input
          id="sitio-id"
          value={siteId}
          onChange={(e) => {
            setSiteId(e.target.value);
            setIdManuallyEdited(true);
          }}
          placeholder="gerencia-legal"
          maxLength={64}
          disabled={isEditing || isSubmitting}
        />
        {!isEditing && (
          <p className="text-xs text-muted-foreground">
            Se usará en la ruta del repositorio (
            <code>/Sites/{siteId || "mi-sitio"}</code>).
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sitio-visibility">Visibilidad *</Label>
        <Select
          value={visibility}
          onValueChange={(value) =>
            setVisibility(value as AlfrescoSiteVisibility)
          }
          disabled={isSubmitting}
        >
          <SelectTrigger id="sitio-visibility">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PRIVATE">
              Privado (solo miembros y grupos asignados)
            </SelectItem>
            <SelectItem value="MODERATED">
              Moderado (visible, ingreso requiere aprobación)
            </SelectItem>
            <SelectItem value="PUBLIC">
              Público (visible para todos los usuarios)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sitio-description">Descripción</Label>
        <Input
          id="sitio-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción breve del alcance documental"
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
          {isEditing ? "Guardar cambios" : "Crear sitio"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SitioFormDialog({
  open,
  sitio,
  isSubmitting,
  errorMessage,
  onClose,
  onCreate,
  onUpdate,
}: SitioFormDialogProps) {
  const isEditing = Boolean(sitio);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar sitio de Alfresco" : "Nuevo sitio en Alfresco"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza el nombre, descripción o visibilidad del espacio documental."
              : "Crea un espacio colaborativo con su propia biblioteca de documentos y permisos."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <SitioFormBody
            key={sitio?.id ?? "new-site"}
            sitio={sitio}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
            onClose={onClose}
            onCreate={onCreate}
            onUpdate={onUpdate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
