import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { ActionIconButton, ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  useAddNodeCommentMutation,
  useDeleteNodeCommentMutation,
  useNodeCommentsQuery,
} from "../hooks/useColaboracion";
import {
  type ComentarioFormValues,
  comentarioFormSchema,
} from "../schemas/colaboracion.schema";

interface NodoComentariosPanelProps {
  nodeId: string;
}

export function NodoComentariosPanel({ nodeId }: NodoComentariosPanelProps) {
  const commentsQuery = useNodeCommentsQuery(nodeId);
  const addMutation = useAddNodeCommentMutation();
  const deleteMutation = useDeleteNodeCommentMutation();

  const form = useForm<ComentarioFormValues>({
    resolver: zodResolver(comentarioFormSchema),
    defaultValues: { content: "" },
  });

  const onSubmit = async (values: ComentarioFormValues) => {
    try {
      await addMutation.mutateAsync({ nodeId, content: values.content });
      form.reset({ content: "" });
      toast.success("Comentario publicado.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteMutation.mutateAsync({ nodeId, commentId });
      toast.success("Comentario eliminado.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const comments = commentsQuery.data?.items ?? [];

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="border-b border-border/70 px-4 py-3">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
          <MessageSquare className="size-4 text-primary" />
          Comentarios
        </CardTitle>
        <CardDescription className="text-xs">
          Anotaciones administrativas guardadas en Alfresco para este nodo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2">
          <FormField
            label="Nuevo comentario"
            error={form.formState.errors.content?.message}
          >
            <textarea
              {...form.register("content")}
              rows={2}
              placeholder="Escribe una observación o nota operativa..."
              className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={addMutation.isPending}>
              {addMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              Publicar comentario
            </Button>
          </div>
        </form>

        {commentsQuery.isLoading ? (
          <Skeleton className="h-16 w-full rounded-lg" />
        ) : commentsQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(commentsQuery.error)} />
        ) : comments.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No hay comentarios registrados en este nodo.
          </p>
        ) : (
          <div className="divide-y divide-border/70 rounded-lg border border-border/80">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="flex items-start justify-between gap-2 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {comment.createdBy?.displayName ?? "Usuario"} ·{" "}
                    {comment.createdAt ? formatDateTime(comment.createdAt) : "—"}
                  </p>
                  <p className="whitespace-pre-wrap text-foreground">
                    {comment.content.replace(/<[^>]+>/g, "")}
                  </p>
                </div>
                <ActionIconButton
                  label="Eliminar comentario"
                  icon={<Trash2 className="size-3.5" />}
                  destructive
                  onClick={() => void handleDelete(comment.id)}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
