import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, FolderInput, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCopyRepoNodeMutation,
  useMoveRepoNodeMutation,
} from "../hooks/useNodosAcciones";
import {
  type MoveOrCopyNodeFormValues,
  moveOrCopyNodeSchema,
} from "../schemas/nodos-acciones.schema";
import type { RepoNodeItem } from "../types/nodos.types";
import type { RepositorioSitio } from "../types/sitios.types";
import { SelectorCarpetaSitio } from "./SelectorCarpetaSitio";
import type { SelectedSiteFolder } from "./SitioFolderTree";

interface NodoMoverCopiarDialogProps {
  mode: "move" | "copy";
  node: RepoNodeItem;
  /** Sitio y carpeta donde está el nodo ahora. */
  sitio: RepositorioSitio;
  carpetaActualId: string;
  onClose: () => void;
}

export function NodoMoverCopiarDialog({
  mode,
  node,
  sitio,
  carpetaActualId,
  onClose,
}: NodoMoverCopiarDialogProps) {
  const moveMutation = useMoveRepoNodeMutation();
  const copyMutation = useCopyRepoNodeMutation();
  const mutation = mode === "move" ? moveMutation : copyMutation;
  const [destino, setDestino] = useState<SelectedSiteFolder | null>(null);
  const Icono = mode === "move" ? FolderInput : Copy;
  const verbo = mode === "move" ? "Mover" : "Copiar";

  const form = useForm<MoveOrCopyNodeFormValues>({
    resolver: zodResolver(moveOrCopyNodeSchema),
    defaultValues: {
      targetParentId: "",
      name: mode === "copy" ? `Copia de ${node.name}` : node.name,
    },
  });
  const mismaCarpeta = mode === "move" && destino?.nodeId === carpetaActualId;

  const onSubmit = (values: MoveOrCopyNodeFormValues) => {
    mutation.mutate(
      {
        nodeId: node.id,
        targetParentId: values.targetParentId,
        name: values.name || undefined,
      },
      {
        onSuccess: () => {
          toast.success(
            `"${node.name}" ${mode === "move" ? "movido" : "copiado"} a "${destino?.label}".`,
          );
          onClose();
        },
      },
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !mutation.isPending && onClose()}
    >
      <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Icono className="size-4 text-primary" />
            {verbo} {node.isFolder ? "carpeta" : "archivo"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Elige la carpeta destino de{" "}
            <span className="font-medium text-foreground">{node.name}</span>.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="min-w-0 space-y-3"
          noValidate
        >
          {mutation.isError && (
            <ErrorAlert message={getApiErrorMessage(mutation.error)} />
          )}

          <FormField
            label="Carpeta destino"
            required
            error={
              mismaCarpeta
                ? "Ya está en esta carpeta. Elige otra."
                : form.formState.errors.targetParentId?.message
            }
          >
            <SelectorCarpetaSitio
              sitioInicial={sitio}
              ocultarId={node.id}
              destino={destino}
              onChange={(carpeta) => {
                setDestino(carpeta);
                form.setValue("targetParentId", carpeta?.nodeId ?? "", {
                  shouldValidate: carpeta !== null,
                });
              }}
            />
          </FormField>

          <FormField
            label="Nombre en destino"
            htmlFor="nodo-destino-nombre"
            error={form.formState.errors.name?.message}
          >
            <Input
              id="nodo-destino-nombre"
              {...form.register("name")}
              className="h-8 text-xs"
              disabled={mutation.isPending}
            />
          </FormField>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending || mismaCarpeta}
            >
              {mutation.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              {verbo}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
