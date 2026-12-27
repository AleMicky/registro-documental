import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ActionIconButton, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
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

const CHIP =
  "inline-flex min-h-7 max-w-full items-center gap-1 rounded-full border px-3 py-1 text-xs break-words transition-colors disabled:opacity-60";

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
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: SIN_SECCION, nombre: SIN_SECCION },
              ...secciones,
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.nombre === value}
                disabled={bloqueado}
                onClick={() => {
                  setModo(null);
                  onChange(s.nombre);
                }}
                className={cn(
                  CHIP,
                  s.nombre === value
                    ? "border-primary bg-primary/10 font-medium text-primary"
                    : "border-border/80 hover:bg-muted/60",
                )}
              >
                {s.nombre === SIN_SECCION
                  ? "Sin sección"
                  : etiquetaSeccion(s.nombre)}
              </button>
            ))}
            <button
              type="button"
              disabled={bloqueado}
              onClick={() => abrir("crear")}
              className={cn(
                CHIP,
                "border-dashed border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <Plus className="size-3 shrink-0" />
              Nueva sección
            </button>
          </div>
        )}

        {modo === null && actual && (
          <div className="flex flex-wrap items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground"
              disabled={bloqueado}
              onClick={() => abrir("editar")}
            >
              <Pencil className="size-3" />
              Renombrar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
              disabled={bloqueado}
              onClick={() => setModo("eliminar")}
            >
              <Trash2 className="size-3" />
              Eliminar
            </Button>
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
