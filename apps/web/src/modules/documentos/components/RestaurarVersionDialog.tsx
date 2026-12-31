import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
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
import { useRestaurarDocumentoVersionMutation } from "../hooks";
import {
  type RestaurarVersionFormValues,
  restaurarVersionSchema,
} from "../schemas";
import type { Documento } from "../types";

interface RestaurarVersionDialogProps {
  documento: Documento;
  versionId: string;
  onClose: () => void;
}

export function RestaurarVersionDialog({
  documento,
  versionId,
  onClose,
}: RestaurarVersionDialogProps) {
  const mutation = useRestaurarDocumentoVersionMutation();
  const form = useForm<RestaurarVersionFormValues>({
    resolver: zodResolver(restaurarVersionSchema),
    defaultValues: { motivo: "" },
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restaurar la versión {versionId}</DialogTitle>
          <DialogDescription>
            Se creará una versión nueva con ese archivo y las demás se
            conservarán en el historial. El documento tendrá una nueva revisión
            y deberá aprobarse otra vez.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          noValidate
          onSubmit={form.handleSubmit(({ motivo }) =>
            mutation.mutate(
              { id: documento.id, versionId, motivo },
              { onSuccess: onClose },
            ),
          )}
        >
          {mutation.isError && (
            <ErrorAlert message={getApiErrorMessage(mutation.error)} />
          )}

          <FormField
            label="Motivo"
            htmlFor="restaurar-motivo"
            required
            error={form.formState.errors.motivo?.message}
          >
            <Input
              id="restaurar-motivo"
              placeholder="Ej. Se subió un archivo equivocado"
              disabled={mutation.isPending}
              {...form.register("motivo")}
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Restaurar versión
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
