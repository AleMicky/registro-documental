import { zodResolver } from "@hookform/resolvers/zod";
import { Folder, Loader2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useCrearCarpetasLoteMutation } from "../hooks/useCarpetasLote";
import {
  type CarpetaLoteNodo,
  type CarpetasLoteFormValues,
  carpetasLoteSchema,
  parseCarpetasLote,
} from "../schemas/carpetas-lote.schema";

interface CrearCarpetasLoteDialogProps {
  nodeId: string;
  folderLabel: string;
  onClose: () => void;
}

function VistaPrevia({ nodos }: { nodos: CarpetaLoteNodo[] }) {
  return (
    <ul className="space-y-1">
      {nodos.map((nodo) => (
        <li key={nodo.name} className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <Folder className="size-3.5 shrink-0 text-amber-500" />
            <span className="truncate">{nodo.name}</span>
          </div>
          <p
            className={cn(
              "ml-5 text-xs break-words",
              nodo.description ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {nodo.description || "Falta la descripción"}
          </p>
          {nodo.children.length > 0 && (
            <div className="mt-1 ml-1.5 border-l border-border/70 pl-3">
              <VistaPrevia nodos={nodo.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function CrearCarpetasLoteDialog({
  nodeId,
  folderLabel,
  onClose,
}: CrearCarpetasLoteDialogProps) {
  const mutation = useCrearCarpetasLoteMutation();
  const form = useForm<CarpetasLoteFormValues>({
    resolver: zodResolver(carpetasLoteSchema),
    defaultValues: { lista: "" },
  });
  const lista = useWatch({ control: form.control, name: "lista" });
  const { nodos, total } = parseCarpetasLote(lista);
  const erroresCreacion = mutation.data?.errores ?? [];

  // Tab agrega sangría (subcarpeta); Shift+Tab sigue moviendo el foco.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab" || event.shiftKey) return;
    event.preventDefault();
    const area = event.currentTarget;
    area.setRangeText("  ", area.selectionStart, area.selectionEnd, "end");
    form.setValue("lista", area.value);
  };

  const handleCreate = form.handleSubmit(() => {
    mutation.mutate(
      { parentId: nodeId, nodos },
      {
        onSuccess: ({ creadas, existentes, errores }) => {
          if (errores.length) return;
          onClose();
          toast.success(
            "Carpetas creadas",
            `${creadas} creadas, ${existentes} ya existían.`,
          );
        },
      },
    );
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !mutation.isPending && onClose()}
    >
      <DialogContent className="w-[95vw] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base">Crear varias carpetas</DialogTitle>
          <DialogDescription className="text-xs">
            Se crearán dentro de{" "}
            <span className="font-medium text-foreground">{folderLabel}</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="min-w-0 space-y-4" noValidate>
          {mutation.isError && (
            <ErrorAlert message={getApiErrorMessage(mutation.error)} />
          )}
          {erroresCreacion.length > 0 && (
            <ErrorAlert
              message={`Creadas: ${mutation.data?.creadas}. No se pudo crear: ${erroresCreacion.join(" · ")}`}
            />
          )}

          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <FormField
              label="Nombre | Descripción, una por línea (Tab = subcarpeta)"
              htmlFor="carpetas-lote"
              required
              error={form.formState.errors.lista?.message}
            >
              <textarea
                id="carpetas-lote"
                rows={11}
                spellCheck={false}
                disabled={mutation.isPending}
                placeholder={
                  "Contratos | Contratos firmados\n  2026 | Gestión 2026\nInformes | Informes técnicos"
                }
                className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
                {...form.register("lista")}
                onKeyDown={handleKeyDown}
              />
            </FormField>

            <div className="min-w-0 space-y-1.5">
              <p className="text-xs font-medium">Vista previa ({total})</p>
              <div className="h-56 overflow-y-auto rounded-lg border border-border/70 bg-muted/30 p-3">
                {total > 0 ? (
                  <VistaPrevia nodos={nodos} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Aquí verá la estructura que se creará.
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={mutation.isPending}>
              {mutation.isPending && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              Crear {total > 0 ? total : ""} carpeta{total === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
