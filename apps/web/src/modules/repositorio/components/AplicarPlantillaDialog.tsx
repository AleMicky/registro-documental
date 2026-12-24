import { zodResolver } from "@hookform/resolvers/zod";
import { Folder, Loader2, Lock } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
  type PlantillaCarpetaNodo,
  useApplyPlantillaMutation,
  usePlantillasQuery,
} from "@/modules/catalogos";

interface AplicarPlantillaDialogProps {
  nodeId: string;
  folderLabel: string;
  onClose: () => void;
}

function EstructuraPreview({ nodos }: { nodos: PlantillaCarpetaNodo[] }) {
  return (
    <ul className="space-y-1">
      {nodos.map((nodo) => (
        <li key={nodo.name} className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <Folder className="size-3.5 shrink-0 text-amber-500" />
            <span className="truncate">{nodo.name}</span>
            {nodo.breakInheritance && (
              <Lock
                className="size-3 shrink-0 text-muted-foreground"
                aria-label="Sin herencia de permisos"
              />
            )}
          </div>
          {!!nodo.children?.length && (
            <div className="mt-1 ml-1.5 border-l border-border/70 pl-3">
              <EstructuraPreview nodos={nodo.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function AplicarPlantillaDialog({
  nodeId,
  folderLabel,
  onClose,
}: AplicarPlantillaDialogProps) {
  const plantillasQuery = usePlantillasQuery(true);
  const applyMutation = useApplyPlantillaMutation();
  const form = useForm<ApplyPlantillaFormValues>({
    resolver: zodResolver(applyPlantillaFormSchema),
    defaultValues: { plantillaId: "" },
  });

  const plantillas = plantillasQuery.data ?? [];
  const plantillaId = useWatch({ control: form.control, name: "plantillaId" });
  const seleccionada = plantillas.find((p) => p.id === plantillaId);

  const handleApply = form.handleSubmit((values) => {
    applyMutation.mutate(
      { id: values.plantillaId, targetFolderId: nodeId },
      {
        onSuccess: (res) => {
          onClose();
          toast.success(
            "Plantilla aplicada",
            `${res.createdCount} carpeta(s) creadas, ${res.skippedExistingCount} ya existían, ${res.aclAppliedCount} ACL aplicadas.`,
          );
        },
      },
    );
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">
            Aplicar plantilla de carpetas
          </DialogTitle>
          <DialogDescription className="text-xs">
            Crea la estructura y sus permisos dentro de{" "}
            <span className="font-medium text-foreground">{folderLabel}</span>.
          </DialogDescription>
        </DialogHeader>

        {plantillasQuery.isLoading ? (
          <Skeleton className="h-24 w-full rounded-lg" />
        ) : plantillasQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(plantillasQuery.error)} />
        ) : plantillas.length === 0 ? (
          <div className="space-y-2 rounded-lg border border-dashed border-border/80 px-3 py-5 text-center">
            <p className="text-xs text-muted-foreground">
              No hay plantillas de carpetas activas en el catálogo.
            </p>
            <Button asChild size="sm" variant="outline" className="h-8 text-xs">
              <Link to="/catalogos?tab=plantillas">Ir al catálogo</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="min-w-0 space-y-4">
            {applyMutation.isError && (
              <ErrorAlert message={getApiErrorMessage(applyMutation.error)} />
            )}
            <FormField
              label="Plantilla"
              required
              error={form.formState.errors.plantillaId?.message}
            >
              <Controller
                control={form.control}
                name="plantillaId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue placeholder="Seleccionar plantilla..." />
                    </SelectTrigger>
                    <SelectContent>
                      {plantillas.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-xs">
                          {p.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            {seleccionada && (
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border/70 bg-muted/30 p-3">
                {seleccionada.descripcion && (
                  <p className="text-[11px] text-muted-foreground">
                    {seleccionada.descripcion}
                  </p>
                )}
                <EstructuraPreview nodos={seleccionada.estructura} />
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Aplicar plantilla
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
