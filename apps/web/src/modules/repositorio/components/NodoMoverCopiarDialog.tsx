import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, FolderInput, Loader2 } from "lucide-react";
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

interface NodoMoverCopiarDialogProps {
  open: boolean;
  mode: "move" | "copy";
  node: RepoNodeItem | null;
  onOpenChange: (open: boolean) => void;
}

export function NodoMoverCopiarDialog({
  open,
  mode,
  node,
  onOpenChange,
}: NodoMoverCopiarDialogProps) {
  const moveMutation = useMoveRepoNodeMutation();
  const copyMutation = useCopyRepoNodeMutation();
  const isSubmitting = moveMutation.isPending || copyMutation.isPending;

  const form = useForm<MoveOrCopyNodeFormValues>({
    resolver: zodResolver(moveOrCopyNodeSchema),
    defaultValues: { targetParentId: "", name: "" },
  });

  useEffect(() => {
    if (open && node) {
      form.reset({
        targetParentId: "",
        name: mode === "copy" ? `Copia de ${node.name}` : node.name,
      });
    }
  }, [open, node, mode, form]);

  const onSubmit = async (values: MoveOrCopyNodeFormValues) => {
    if (!node) return;
    const payload = {
      nodeId: node.id,
      targetParentId: values.targetParentId.trim(),
      name: values.name?.trim() || undefined,
    };
    try {
      if (mode === "move") {
        await moveMutation.mutateAsync(payload);
        toast.success(`"${node.name}" movido correctamente.`);
      } else {
        await copyMutation.mutateAsync(payload);
        toast.success(`"${node.name}" copiado correctamente.`);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {mode === "move" ? (
              <FolderInput className="size-4 text-primary" />
            ) : (
              <Copy className="size-4 text-primary" />
            )}
            {mode === "move" ? "Mover nodo" : "Copiar nodo"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Indica el identificador UUID de la carpeta destino en Alfresco para{" "}
            <span className="font-medium text-foreground">{node?.name}</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          <FormField
            label="ID de carpeta destino"
            required
            error={form.formState.errors.targetParentId?.message}
            hint="Puedes copiar el ID de cualquier carpeta desde su cabecera en el explorador."
          >
            <Input
              {...form.register("targetParentId")}
              placeholder="Ej. 3b8e4f92-1234-4abc-9def-0123456789ab"
              className="h-8 font-mono text-xs"
            />
          </FormField>

          <FormField
            label="Nombre en destino (opcional)"
            error={form.formState.errors.name?.message}
          >
            <Input
              {...form.register("name")}
              placeholder="Dejar igual para conservar el nombre actual"
              className="h-8 text-xs"
            />
          </FormField>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {mode === "move" ? "Mover" : "Copiar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
