import { Loader2 } from "lucide-react";
import type { FormEventHandler } from "react";
import type { UseFormReturn } from "react-hook-form";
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
import type { CreateSitioEsquemaValues } from "./SitioEstructuraCodigoTab.shared";

interface SitioFormatoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  siteTitle: string;
  editando: boolean;
  form: UseFormReturn<CreateSitioEsquemaValues>;
  error: string | null;
  isSaving: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export function SitioFormatoDialog({
  open,
  onOpenChange,
  siteTitle,
  editando,
  form,
  error,
  isSaving,
  onSubmit,
}: SitioFormatoDialogProps) {
  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">
            {editando ? "Editar formato" : "Nueva estructura de código"} —{" "}
            {siteTitle}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {editando
              ? "Los códigos ya generados no cambian."
              : "Se creará vinculada a este sitio y se asignará como su estructura activa."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          {error && <ErrorAlert message={error} />}
          <FormField
            label="Código único"
            required
            error={errors.codigo?.message}
          >
            <Input
              {...form.register("codigo")}
              className="h-9 font-mono text-xs uppercase"
            />
          </FormField>
          <FormField
            label="Nombre descriptivo"
            required
            error={errors.nombre?.message}
          >
            <Input {...form.register("nombre")} className="h-9 text-xs" />
          </FormField>
          <FormField
            label="Prefijo fijo inicial"
            required={!editando}
            error={errors.prefijoInicial?.message}
          >
            <Input
              {...form.register("prefijoInicial")}
              placeholder="Ej. EC, GG, PRY"
              className="h-9 font-mono text-xs uppercase"
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
              {editando ? "Guardar" : "Crear y activar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
