import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Tag } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActionIconButton,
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
  useGlobalTagsQuery,
  useUpdateGlobalTagMutation,
} from "../hooks/useColaboracion";
import { type TagFormValues, tagFormSchema } from "../schemas/colaboracion.schema";
import type { RepoTag } from "../types/colaboracion.types";

export function TagsGlobalPanel() {
  const [editingTag, setEditingTag] = useState<RepoTag | null>(null);
  const tagsQuery = useGlobalTagsQuery(0, 100);
  const updateMutation = useUpdateGlobalTagMutation();

  const form = useForm<TagFormValues>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: { tag: "" },
  });

  const openEdit = (item: RepoTag) => {
    setEditingTag(item);
    form.reset({ tag: item.tag });
  };

  const onSubmit = async (values: TagFormValues) => {
    if (!editingTag) return;
    try {
      await updateMutation.mutateAsync({
        tagId: editingTag.id,
        tag: values.tag,
      });
      toast.success("Etiqueta renombrada en todo el repositorio.");
      setEditingTag(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const items = tagsQuery.data?.items ?? [];

  return (
    <>
      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="border-b border-border/70 px-4 py-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
            <Tag className="size-4 text-primary" />
            Catálogo Global de Etiquetas
          </CardTitle>
          <CardDescription className="text-xs">
            Visualiza y renombra etiquetas nativas de Alfresco en todo el repositorio.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          {tagsQuery.isLoading ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : tagsQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(tagsQuery.error)} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Tag />}
              title="Sin etiquetas globales"
              description="Todavía no se han creado etiquetas en los nodos de Alfresco."
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/20 py-1 pr-1 pl-2.5 text-xs"
                >
                  <span className="font-medium">{item.tag}</span>
                  {typeof item.count === "number" && (
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {item.count}
                    </Badge>
                  )}
                  <ActionIconButton
                    label="Renombrar etiqueta"
                    icon={<Pencil className="size-3.5" />}
                    onClick={() => openEdit(item)}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(editingTag)}
        onOpenChange={(open) => {
          if (!open) setEditingTag(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Renombrar etiqueta</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <FormField
              label="Nuevo nombre"
              required
              error={form.formState.errors.tag?.message}
            >
              <Input {...form.register("tag")} className="h-8 text-xs" />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingTag(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                Guardar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
