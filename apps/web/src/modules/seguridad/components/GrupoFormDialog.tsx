import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  type CreateGrupoFormValues,
  createGrupoSchema,
  type UpdateGrupoFormValues,
  updateGrupoSchema,
} from "../schemas/grupos.schema";
import type {
  CreateGrupoPayload,
  SeguridadGrupo,
} from "../types/grupos.types";
import type { SeguridadRol } from "../types/roles.types";
import { flattenGrupos } from "../utils/grupos.util";

const ROOT_PARENT_VALUE = "__ROOT__";

interface GrupoFormDialogProps {
  open: boolean;
  editingGrupo: SeguridadGrupo | null;
  defaultParentId?: string | null;
  availableGrupos: SeguridadGrupo[];
  availableRoles: SeguridadRol[];
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (payload: CreateGrupoPayload) => void;
  onUpdate: (id: string, name: string) => void;
}

export function GrupoFormDialog({
  open,
  editingGrupo,
  defaultParentId,
  availableGrupos,
  availableRoles,
  isSubmitting,
  onOpenChange,
  onCreate,
  onUpdate,
}: GrupoFormDialogProps) {
  const isEditing = Boolean(editingGrupo);

  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );

  const createForm = useForm<CreateGrupoFormValues>({
    resolver: zodResolver(createGrupoSchema),
    defaultValues: {
      name: "",
      parentId: ROOT_PARENT_VALUE,
      roles: [],
    },
  });

  const updateForm = useForm<UpdateGrupoFormValues>({
    resolver: zodResolver(updateGrupoSchema),
    defaultValues: {
      name: "",
    },
  });

  useEffect(() => {
    if (open) {
      if (editingGrupo) {
        updateForm.reset({
          name: editingGrupo.name,
        });
      } else {
        createForm.reset({
          name: "",
          parentId: defaultParentId || ROOT_PARENT_VALUE,
          roles: [],
        });
      }
    }
  }, [open, editingGrupo, defaultParentId, createForm, updateForm]);

  const handleCreateSubmit = (values: CreateGrupoFormValues) => {
    onCreate({
      name: values.name,
      parentId:
        values.parentId && values.parentId !== ROOT_PARENT_VALUE
          ? values.parentId
          : undefined,
      roles: values.roles.length > 0 ? values.roles : undefined,
    });
  };

  const handleUpdateSubmit = (values: UpdateGrupoFormValues) => {
    if (!editingGrupo) return;
    onUpdate(editingGrupo.id, values.name);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Renombrar grupo" : "Nuevo grupo de Keycloak"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Actualiza el nombre del grupo "${editingGrupo?.path}".`
              : "Organiza usuarios por gerencia, área o unidad y asigna roles heredados."}
          </DialogDescription>
        </DialogHeader>

        {isEditing && editingGrupo ? (
          <form
            onSubmit={updateForm.handleSubmit(handleUpdateSubmit)}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Nombre del grupo"
              htmlFor="edit-grupo-name"
              required
              error={updateForm.formState.errors.name?.message}
            >
              <Input
                id="edit-grupo-name"
                placeholder="Gerencia Legal"
                {...updateForm.register("name")}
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
            onSubmit={createForm.handleSubmit(handleCreateSubmit)}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Nombre del grupo"
              htmlFor="create-grupo-name"
              required
              error={createForm.formState.errors.name?.message}
            >
              <Input
                id="create-grupo-name"
                placeholder="Gerencia Legal"
                {...createForm.register("name")}
              />
            </FormField>

            <FormField
              label="Grupo padre (opcional)"
              hint="Déjalo como grupo raíz o elige un grupo existente para crear un subgrupo."
              error={createForm.formState.errors.parentId?.message}
            >
              <Controller
                control={createForm.control}
                name="parentId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Grupo raíz (sin padre)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ROOT_PARENT_VALUE}>
                        Grupo raíz (nivel superior)
                      </SelectItem>
                      {flatGrupos.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.path}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <Controller
              control={createForm.control}
              name="roles"
              render={({ field, fieldState }) => {
                const toggleRole = (roleName: string) => {
                  const next = field.value.includes(roleName)
                    ? field.value.filter((item) => item !== roleName)
                    : [...field.value, roleName];
                  field.onChange(next);
                };

                return (
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Roles heredados iniciales ({field.value.length})
                    </Label>
                    <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-2.5">
                      {availableRoles.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No hay roles disponibles.
                        </p>
                      ) : (
                        availableRoles.map((role) => (
                          <label
                            key={role.id}
                            className="flex cursor-pointer items-start gap-2 text-sm"
                          >
                            <Checkbox
                              checked={field.value.includes(role.name)}
                              onCheckedChange={() => toggleRole(role.name)}
                              className="mt-0.5"
                            />
                            <span className="leading-tight">
                              <span className="block font-mono text-xs font-medium">
                                {role.name}
                              </span>
                              {role.description && (
                                <span className="block text-xs text-muted-foreground">
                                  {role.description}
                                </span>
                              )}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                    {fieldState.error?.message && (
                      <p className="text-xs text-destructive">
                        {fieldState.error.message}
                      </p>
                    )}
                  </div>
                );
              }}
            />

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
                Crear grupo
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
