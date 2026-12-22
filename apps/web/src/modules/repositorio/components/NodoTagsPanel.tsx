import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Tag, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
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
import { toast } from "@/lib/toast";
import {
  useAddNodeTagMutation,
  useNodeTagsQuery,
  useRemoveNodeTagMutation,
} from "../hooks/useColaboracion";
import { type TagFormValues, tagFormSchema } from "../schemas/colaboracion.schema";

interface NodoTagsPanelProps {
  nodeId: string;
}

export function NodoTagsPanel({ nodeId }: NodoTagsPanelProps) {
  const tagsQuery = useNodeTagsQuery(nodeId);
  const addTagMutation = useAddNodeTagMutation();
  const removeTagMutation = useRemoveNodeTagMutation();

  const form = useForm<TagFormValues>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: { tag: "" },
  });

  const onSubmit = async (values: TagFormValues) => {
    try {
      await addTagMutation.mutateAsync({ nodeId, tag: values.tag });
      form.reset({ tag: "" });
      toast.success(`Etiqueta "${values.tag}" agregada.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleRemove = async (tagId: string, label: string) => {
    try {
      await removeTagMutation.mutateAsync({ nodeId, tagId });
      toast.success(`Etiqueta "${label}" quitada.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const tags = tagsQuery.data?.items ?? [];

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="border-b border-border/70 px-4 py-3">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
          <Tag className="size-4 text-primary" />
          Etiquetas (Tags)
        </CardTitle>
        <CardDescription className="text-xs">
          Etiquetas nativas de Alfresco asignadas a este nodo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex items-start gap-2"
        >
          <div className="flex-1">
            <FormField
              label="Nueva etiqueta"
              error={form.formState.errors.tag?.message}
            >
              <Input
                {...form.register("tag")}
                placeholder="Nueva etiqueta (ej. prioritario, auditoria-2026)"
                className="h-8 text-xs"
              />
            </FormField>
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={addTagMutation.isPending}
            className="h-8"
          >
            {addTagMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
            Agregar
          </Button>
        </form>

        {tagsQuery.isLoading ? (
          <Skeleton className="h-8 w-full rounded-md" />
        ) : tagsQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(tagsQuery.error)} />
        ) : tags.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Sin etiquetas asignadas.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((item) => (
              <Badge
                key={item.id}
                variant="secondary"
                className="gap-1 py-0.5 pr-1 pl-2 text-xs font-normal"
              >
                <span>{item.tag}</span>
                <button
                  type="button"
                  onClick={() => void handleRemove(item.id, item.tag)}
                  disabled={removeTagMutation.isPending}
                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                  aria-label={`Quitar etiqueta ${item.tag}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
