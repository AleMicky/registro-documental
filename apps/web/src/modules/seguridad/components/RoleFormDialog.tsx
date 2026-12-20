import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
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
  type CreateRolFormValues,
  createRolSchema,
  type UpdateRolFormValues,
  updateRolSchema,
} from "../schemas/seguridad.schema";
import type { SeguridadRol } from "../types/seguridad.types";

interface RoleFormDialogProps {
  open: boolean;
  editingRol: SeguridadRol | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (values: CreateRolFormValues) => void;
  onUpdate: (name: string, values: UpdateRolFormValues) => void;
}

export function RoleFormDialog({
  open,
  editingRol,
  isSubmitting,
  onOpenChange,
  onCreate,
  onUpdate,
}: RoleFormDialogProps) {
  const isEditing = Boolean(editingRol);

  const createForm = useForm<CreateRolFormValues>({
    resolver: zodResolver(createRolSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const updateForm = useForm<UpdateRolFormValues>({
    resolver: zodResolver(updateRolSchema),
    defaultValues: {
      description: "",
    },
  });

  useEffect(() => {
    if (open) {
      if (editingRol) {
        updateForm.reset({ description: editingRol.description ?? "" });
      } else {
        createForm.reset({ name: "", description: "" });
      }
    }
  }, [open, editingRol, createForm, updateForm]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar rol" : "Nuevo rol de Keycloak"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Actualiza la descripción del rol "${editingRol?.name}".`
              : "Crea un nuevo rol de realm para asignar permisos a usuarios o grupos."}
          </DialogDescription>
        </DialogHeader>

        {isEditing && editingRol ? (
          <form
            onSubmit={updateForm.handleSubmit((values) =>
              onUpdate(editingRol.name, values),
            )}
            className="space-y-4"
            noValidate
          >
            <FormField label="Nombre del rol" htmlFor="edit-rol-name">
              <Input
                id="edit-rol-name"
                value={editingRol.name}
                disabled
                className="font-mono"
              />
            </FormField>

            <FormField
              label="Descripción"
              htmlFor="edit-rol-description"
              error={updateForm.formState.errors.description?.message}
            >
              <Input
                id="edit-rol-description"
                placeholder="Describe el alcance del rol..."
                {...updateForm.register("description")}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form
            onSubmit={createForm.handleSubmit(onCreate)}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Nombre del rol"
              htmlFor="create-rol-name"
              required
              hint="Usa minúsculas y guiones bajos, por ejemplo: registro_auditor"
              error={createForm.formState.errors.name?.message}
            >
              <Input
                id="create-rol-name"
                placeholder="registro_auditor"
                className="font-mono"
                {...createForm.register("name")}
              />
            </FormField>

            <FormField
              label="Descripción (opcional)"
              htmlFor="create-rol-description"
              error={createForm.formState.errors.description?.message}
            >
              <Input
                id="create-rol-description"
                placeholder="Consulta y auditoría de expedientes y documentos"
                {...createForm.register("description")}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Crear rol
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
