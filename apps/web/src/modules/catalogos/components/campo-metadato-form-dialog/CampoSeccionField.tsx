import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ActionIconButton, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  etiquetaSeccion,
  SIN_SECCION,
} from "@/modules/catalogos/components/campo-metadato-form-dialog/campoDatosBase";
import {
  useSeccionesCampoMutations,
  useSeccionesCampoQuery,
} from "@/modules/catalogos/hooks/useSeccionesCampo";

const schema = z.object({
  nombre: z.string().trim().min(1, "Escriba un nombre").max(40),
});

interface CampoSeccionFieldProps {
  siteId: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

export function CampoSeccionField({
  siteId,
  value,
  onChange,
  disabled,
}: CampoSeccionFieldProps) {
  const [modo, setModo] = useState<"crear" | "editar" | "eliminar" | null>(
    null,
  );
  const seccionesQuery = useSeccionesCampoQuery(siteId);
  const { create, update, remove } = useSeccionesCampoMutations();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { nombre: "" },
  });

  const secciones = seccionesQuery.data ?? [];
  const actual = secciones.find((s) => s.nombre === value);
  const pending = create.isPending || update.isPending || remove.isPending;
  const bloqueado = disabled || pending;

  const abrir = (next: "crear" | "editar") => {
    reset({ nombre: next === "editar" ? etiquetaSeccion(value) : "" });
    setModo(next);
  };

  const terminar = (grupo: string, mensaje: string) => {
    onChange(grupo);
    setModo(null);
    toast.success(mensaje);
  };
  const onError = (err: unknown) =>
    toast.error("No se pudo guardar la sección", getApiErrorMessage(err));

  // Sin <form> propio: este campo ya está dentro del formulario del diálogo.
  const guardar = handleSubmit(({ nombre }) => {
    if (modo === "editar" && actual) {
      update.mutate(
        { id: actual.id, nombre },
        {
          onSuccess: (s) => terminar(s.nombre, "Sección actualizada"),
          onError,
        },
      );
    } else {
      create.mutate(
        { siteId, nombre },
        {
          onSuccess: (s) => terminar(s.nombre, "Sección creada"),
          onError,
        },
      );
    }
  });

  const eliminar = () => {
    if (!actual) return;
    remove.mutate(actual.id, {
      onSuccess: () => terminar(SIN_SECCION, "Sección eliminada"),
      onError,
    });
  };

  return (
    <FormField
      label="Sección (opcional)"
      htmlFor={
        modo === "crear" || modo === "editar"
          ? "dlg-campo-seccion"
          : undefined
      }
      error={errors.nombre?.message}
    >
      <div className="min-w-0 space-y-2">
        {modo === "crear" || modo === "editar" ? (
          <div className="flex items-center gap-1">
            <Input
              id="dlg-campo-seccion"
              className="h-8.5 min-w-0 flex-1 text-xs"
              placeholder="Nombre de la sección"
              maxLength={40}
              autoFocus
              disabled={bloqueado}
              {...register("nombre")}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                void guardar();
              }}
            />
            <ActionIconButton
              label="Guardar sección"
              icon={<Check className="size-3.5" />}
              disabled={bloqueado}
              onClick={() => void guardar()}
            />
            <ActionIconButton
              label="Cancelar"
              icon={<X className="size-3.5" />}
              disabled={bloqueado}
              onClick={() => setModo(null)}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <Select
                value={value}
                onValueChange={(next) => {
                  setModo(null);
                  onChange(next);
                }}
                disabled={bloqueado}
              >
                <SelectTrigger className="h-8.5 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_SECCION}>Sin sección</SelectItem>
                  {secciones.map((s) => (
                    <SelectItem key={s.id} value={s.nombre}>
                      {etiquetaSeccion(s.nombre)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ActionIconButton
              label="Crear sección"
              icon={<Plus className="size-3.5" />}
              disabled={bloqueado}
              onClick={() => abrir("crear")}
            />
            <ActionIconButton
              label="Editar sección"
              icon={<Pencil className="size-3.5" />}
              disabled={bloqueado || !actual}
              onClick={() => abrir("editar")}
            />
            <ActionIconButton
              label="Eliminar sección"
              icon={<Trash2 className="size-3.5" />}
              destructive
              disabled={bloqueado || !actual}
              onClick={() => setModo("eliminar")}
            />
          </div>
        )}

        {modo === "eliminar" && actual && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="min-w-0 flex-1 text-muted-foreground">
              ¿Eliminar "{etiquetaSeccion(actual.nombre)}"? Sus campos quedan sin
              sección.
            </span>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="h-8 text-xs"
              disabled={bloqueado}
              onClick={eliminar}
            >
              Eliminar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              disabled={bloqueado}
              onClick={() => setModo(null)}
            >
              No
            </Button>
          </div>
        )}
      </div>
    </FormField>
  );
}
