import { zodResolver } from "@hookform/resolvers/zod";
import { Boxes, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCmmModelDetailQuery,
  useCmmModelsQuery,
  useCreateCmmModelMutation,
  useDeleteCmmModelMutation,
  useUpdateCmmModelStatusMutation,
} from "@/modules/repositorio/hooks/useModelosCmm";
import {
  type CreateCmmModelFormValues,
  createCmmModelSchema,
} from "@/modules/repositorio/schemas/modelos-cmm.schema";
import { ModelosCmmCardHeader } from "@/modules/repositorio/components/modelos-cmm-panel/ModelosCmmCardHeader";

export function ModelosCmmPanel() {
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  const modelsQuery = useCmmModelsQuery();
  const detailQuery = useCmmModelDetailQuery(selectedModel);
  const createMutation = useCreateCmmModelMutation();
  const statusMutation = useUpdateCmmModelStatusMutation();
  const deleteMutation = useDeleteCmmModelMutation();

  const form = useForm<CreateCmmModelFormValues>({
    resolver: zodResolver(createCmmModelSchema),
    defaultValues: {
      name: "",
      namespacePrefix: "",
      namespaceUri: "http://www.ende.bo/model/custom/1.0",
      description: "",
    },
  });

  const onCreate = async (values: CreateCmmModelFormValues) => {
    try {
      const created = await createMutation.mutateAsync(values);
      toast.success(`Modelo "${created.name}" creado en estado DRAFT.`);
      setCreateOpen(false);
      setSelectedModel(created.name);
      form.reset();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleToggleStatus = async (name: string, currentStatus: string) => {
    const nextStatus = currentStatus === "ACTIVE" ? "DRAFT" : "ACTIVE";
    try {
      await statusMutation.mutateAsync({ modelName: name, status: nextStatus });
      toast.success(`Modelo "${name}" cambiado a ${nextStatus}.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!deleteName) return;
    try {
      await deleteMutation.mutateAsync(deleteName);
      toast.success(`Modelo "${deleteName}" eliminado.`);
      if (selectedModel === deleteName) setSelectedModel(null);
      setDeleteName(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const models = modelsQuery.data ?? [];

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="gap-0 border-border/80 py-0">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 px-4 py-3">
            <div>
              <CardTitle className="text-sm font-semibold">
                Modelos CMM
              </CardTitle>
              <CardDescription className="text-xs">
                Modelos dinámicos de contenido en Alfresco.
              </CardDescription>
            </div>
            <Button size="xs" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" />
              Nuevo
            </Button>
          </CardHeader>
          <CardContent className="p-2">
            {modelsQuery.isLoading ? (
              <Skeleton className="h-32 w-full rounded-lg" />
            ) : modelsQuery.isError ? (
              <ErrorAlert message={getApiErrorMessage(modelsQuery.error)} />
            ) : models.length === 0 ? (
              <EmptyState
                icon={<Boxes />}
                title="Sin modelos CMM"
                description="Aún no hay modelos dinámicos creados vía CMM."
              />
            ) : (
              <div className="space-y-1">
                {models.map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setSelectedModel(m.name)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      selectedModel === m.name
                        ? "border-primary/40 bg-primary/5"
                        : "border-transparent hover:bg-muted/50"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.name}</p>
                      <p className="truncate font-mono text-[10px] text-muted-foreground">
                        {m.namespacePrefix} · {m.namespaceUri}
                      </p>
                    </div>
                    <Badge
                      variant={m.status === "ACTIVE" ? "default" : "secondary"}
                      className="ml-2 h-5 shrink-0 text-[10px]"
                    >
                      {m.status}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <ModelosCmmCardHeader
          selectedModel={selectedModel}
          detailQuery={detailQuery}
          statusMutation={statusMutation}
          handleToggleStatus={handleToggleStatus}
          setDeleteName={setDeleteName}
        />
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Nuevo modelo CMM</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onCreate)} className="space-y-3">
            <FormField
              label="Nombre del modelo"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                {...form.register("name")}
                placeholder="Ej. endeExtras"
                className="h-8 font-mono text-xs"
              />
            </FormField>
            <FormField
              label="Prefijo (namespacePrefix)"
              required
              error={form.formState.errors.namespacePrefix?.message}
            >
              <Input
                {...form.register("namespacePrefix")}
                placeholder="Ej. endeext"
                className="h-8 font-mono text-xs"
              />
            </FormField>
            <FormField
              label="URI del namespace"
              required
              error={form.formState.errors.namespaceUri?.message}
            >
              <Input
                {...form.register("namespaceUri")}
                className="h-8 font-mono text-xs"
              />
            </FormField>
            <FormField label="Descripción">
              <Input
                {...form.register("description")}
                className="h-8 text-xs"
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                Crear
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteName)}
        onCancel={() => setDeleteName(null)}
        title="Eliminar modelo CMM"
        description={`¿Eliminar el modelo "${deleteName ?? ""}"? Solo es posible en estado DRAFT.`}
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </>
  );
}
