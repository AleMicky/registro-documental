import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useImportAlfrescoUsersDialogModel } from "@/modules/seguridad/hooks/import-alfresco-users-dialog/useImportAlfrescoUsersDialogModel";

interface ImportAlfrescoUsersDialogSection2Props {
  importResult: NonNullable<
    ReturnType<typeof useImportAlfrescoUsersDialogModel>["importResult"]
  >;
  setImportResult: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["setImportResult"];
  previewQuery: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["previewQuery"];
  handleOpenChange: ReturnType<
    typeof useImportAlfrescoUsersDialogModel
  >["handleOpenChange"];
}

export function ImportAlfrescoUsersDialogSection2({
  importResult,
  setImportResult,
  previewQuery,
  handleOpenChange,
}: ImportAlfrescoUsersDialogSection2Props) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-md border p-3 text-center">
          <p className="text-xs text-muted-foreground">Importados</p>
          <p className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
            {importResult.importedCount}
          </p>
        </div>
        <div className="rounded-md border p-3 text-center">
          <p className="text-xs text-muted-foreground">Omitidos</p>
          <p className="text-xl font-semibold">{importResult.skippedCount}</p>
        </div>
        <div className="rounded-md border p-3 text-center">
          <p className="text-xs text-muted-foreground">Con error</p>
          <p className="text-xl font-semibold text-destructive">
            {importResult.failedCount}
          </p>
        </div>
        <div className="rounded-md border p-3 text-center">
          <p className="text-xs text-muted-foreground">Grupos creados</p>
          <p className="text-xl font-semibold">
            {importResult.groupsCreatedCount}
          </p>
        </div>
      </div>

      <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
        {importResult.items.map((item) => (
          <div
            key={item.username}
            className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
          >
            <div className="flex min-w-0 items-center gap-2">
              {item.status === "imported" ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              ) : item.status === "failed" ? (
                <XCircle className="size-4 shrink-0 text-destructive" />
              ) : (
                <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-medium">
                  {item.username}
                </p>
                {item.reason && (
                  <p className="truncate text-xs text-muted-foreground">
                    {item.reason}
                  </p>
                )}
                {item.groupsAssigned && item.groupsAssigned.length > 0 && (
                  <p className="truncate text-xs text-muted-foreground">
                    Grupos: {item.groupsAssigned.join(", ")}
                  </p>
                )}
              </div>
            </div>
            <Badge
              variant={
                item.status === "imported"
                  ? "default"
                  : item.status === "failed"
                    ? "destructive"
                    : "secondary"
              }
              className="text-[10px]"
            >
              {item.status === "imported"
                ? "Importado"
                : item.status === "failed"
                  ? "Error"
                  : "Omitido"}
            </Badge>
          </div>
        ))}
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setImportResult(null);
            void previewQuery.refetch();
          }}
        >
          Importar más
        </Button>
        <Button type="button" onClick={() => handleOpenChange(false)}>
          Cerrar
        </Button>
      </DialogFooter>
    </div>
  );
}
