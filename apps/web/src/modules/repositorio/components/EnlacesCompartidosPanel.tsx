import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Link2, Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  FormField,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  useCreateSharedLinkMutation,
  useDeleteSharedLinkMutation,
  useSharedLinksQuery,
} from "../hooks/useBusquedaAfts";
import {
  type CreateSharedLinkFormValues,
  createSharedLinkSchema,
} from "../schemas/busqueda.schema";

export function EnlacesCompartidosPanel() {
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const linksQuery = useSharedLinksQuery(0, 50);
  const createMutation = useCreateSharedLinkMutation();
  const deleteMutation = useDeleteSharedLinkMutation();

  const form = useForm<CreateSharedLinkFormValues>({
    resolver: zodResolver(createSharedLinkSchema),
    defaultValues: { nodeId: "", expiresAt: "" },
  });

  const onSubmit = async (values: CreateSharedLinkFormValues) => {
    try {
      const expiresAt = values.expiresAt?.trim()
        ? new Date(values.expiresAt).toISOString()
        : undefined;
      await createMutation.mutateAsync({
        nodeId: values.nodeId.trim(),
        expiresAt,
      });
      form.reset({ nodeId: "", expiresAt: "" });
      toast.success("Enlace compartido creado correctamente.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleRevoke = async () => {
    if (!revokeId) return;
    try {
      await deleteMutation.mutateAsync(revokeId);
      toast.success("Enlace compartido revocado.");
      setRevokeId(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const items = linksQuery.data?.items ?? [];

  return (
    <>
      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="border-b border-border/70 px-4 py-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
            <Link2 className="size-4 text-primary" />
            Enlaces Compartidos Activos (QuickShare)
          </CardTitle>
          <CardDescription className="text-xs">
            Audita, crea y revoca enlaces públicos de documentos compartidos desde Alfresco.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-2 md:grid-cols-[1fr_200px_auto] md:items-end"
          >
            <FormField
              label="ID del documento (nodeId)"
              error={form.formState.errors.nodeId?.message}
            >
              <Input
                {...form.register("nodeId")}
                placeholder="UUID del documento en Alfresco"
                className="h-8 font-mono text-xs"
              />
            </FormField>
            <FormField label="Expiración (opcional)">
              <Input
                type="datetime-local"
                {...form.register("expiresAt")}
                className="h-8 text-xs"
              />
            </FormField>
            <Button
              type="submit"
              size="sm"
              className="h-8"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
              Crear enlace
            </Button>
          </form>

          {linksQuery.isLoading ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : linksQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(linksQuery.error)} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Link2 />}
              title="Sin enlaces compartidos"
              description="No existen documentos compartidos públicamente en Alfresco."
            />
          ) : (
            <div className="divide-y divide-border/70 rounded-lg border border-border/80">
              {items.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{link.name}</span>
                      <Badge
                        variant="outline"
                        className="h-4 font-mono text-[10px]"
                      >
                        {link.id}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Compartido por {link.sharedByUser?.displayName ?? "—"}
                      {link.expiresAt
                        ? ` · Expira: ${formatDateTime(link.expiresAt)}`
                        : " · Sin fecha de expiración"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <ActionIconButton
                      label="Copiar ID compartido"
                      icon={<Copy className="size-3.5" />}
                      onClick={() => {
                        void navigator.clipboard.writeText(link.id);
                        toast.success("ID de enlace copiado.");
                      }}
                    />
                    <ActionIconButton
                      label="Revocar enlace"
                      icon={<Trash2 className="size-3.5" />}
                      destructive
                      onClick={() => setRevokeId(link.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(revokeId)}
        onCancel={() => setRevokeId(null)}
        title="Revocar enlace compartido"
        description="El enlace público dejará de funcionar inmediatamente. ¿Deseas continuar?"
        confirmLabel="Revocar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleRevoke}
      />
    </>
  );
}
