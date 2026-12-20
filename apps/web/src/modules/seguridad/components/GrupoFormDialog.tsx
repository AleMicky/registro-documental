import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
  type GrupoFormValues,
  grupoFormSchema,
} from "../schemas/seguridad.schema";
import type {
  CreateGrupoPayload,
  SeguridadGrupo,
  SeguridadRol,
} from "../types/seguridad.types";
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
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );

  const form = useForm<GrupoFormValues>({
    resolver: zodResolver(grupoFormSchema),
    defaultValues: {
      name: "",
      parentId: ROOT_PARENT_VALUE,
    },
  });

  useEffect(() => {
    if (open) {
      if (editingGrupo) {
        form.reset({
          name: editingGrupo.name,
          parentId: editingGrupo.parentId ?? ROOT_PARENT_VALUE,
        });
      } else {
        form.reset({
          name: "",
          parentId: defaultParentId || ROOT_PARENT_VALUE,
        });
      }
    }
  }, [open, editingGrupo, defaultParentId, form]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedRoles([]);
    }
    onOpenChange(nextOpen);
  };

  const toggleRole = (roleName: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((item) => item !== roleName)
        : [...prev, roleName],
    );
  };

  const handleSubmit = (values: GrupoFormValues) => {
    if (isEditing && editingGrupo) {
      onUpdate(editingGrupo.id, values.name.trim());
      return;
    }

    onCreate({
      name: values.name.trim(),
      parentId:
        values.parentId && values.parentId !== ROOT_PARENT_VALUE
          ? values.parentId
          : undefined,
      roles: selectedRoles.length > 0 ? selectedRoles : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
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

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Nombre del grupo"
            htmlFor="grupo-name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="grupo-name"
              placeholder="Gerencia Legal"
              {...form.register("name")}
            />
          </FormField>

          {!isEditing && (
            <>
              <FormField
                label="Grupo padre (opcional)"
                hint="Déjalo como grupo raíz o elige un grupo existente para crear un subgrupo."
              >
                <Controller
                  control={form.control}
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

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Roles heredados iniciales ({selectedRoles.length})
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
                          checked={selectedRoles.includes(role.name)}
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
              </div>
            </>
          )}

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
              {isEditing ? "Guardar cambios" : "Crear grupo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
