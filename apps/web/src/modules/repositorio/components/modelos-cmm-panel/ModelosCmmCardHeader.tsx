import type { UseQueryResult } from "@tanstack/react-query";
import type { RepoCmmModelDetail } from "@/modules/repositorio/types/modelos-cmm.types";
import type { UseMutationResult } from "@tanstack/react-query";
import type { RepoCmmModel } from "@/modules/repositorio/types/modelos-cmm.types";
import { Boxes, CheckCircle2, Power, Trash2 } from "lucide-react";
import { EmptyState, ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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

interface ModelosCmmCardHeaderProps {
  selectedModel: string | null;
  detailQuery: UseQueryResult<RepoCmmModelDetail, Error>;
  statusMutation: UseMutationResult<
    RepoCmmModel,
    Error,
    { modelName: string; status: "ACTIVE" | "DRAFT" },
    unknown
  >;
  handleToggleStatus: (name: string, currentStatus: string) => Promise<void>;
  setDeleteName: React.Dispatch<React.SetStateAction<string | null>>;
}

export function ModelosCmmCardHeader({
  selectedModel,
  detailQuery,
  statusMutation,
  handleToggleStatus,
  setDeleteName,
}: ModelosCmmCardHeaderProps) {
  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="border-b border-border/70 px-4 py-3">
        <CardTitle className="text-sm font-semibold">
          {selectedModel ? `Detalle: ${selectedModel}` : "Inspector de Modelo"}
        </CardTitle>
        <CardDescription className="text-xs">
          Tipos, aspectos y propiedades declaradas en el modelo seleccionado.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4">
        {!selectedModel ? (
          <EmptyState
            icon={<Boxes />}
            title="Selecciona un modelo"
            description="Haz clic en un modelo CMM de la izquierda para inspeccionar sus tipos y aspectos."
          />
        ) : detailQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : detailQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(detailQuery.error)} />
        ) : detailQuery.data ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-mono text-[11px]">
                  Prefijo: <strong>{detailQuery.data.namespacePrefix}</strong> ·
                  URI: {detailQuery.data.namespaceUri}
                </p>
                {detailQuery.data.description && (
                  <p className="text-muted-foreground">
                    {detailQuery.data.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="outline"
                  disabled={statusMutation.isPending}
                  onClick={() =>
                    void handleToggleStatus(
                      detailQuery.data!.name,
                      detailQuery.data!.status,
                    )
                  }
                >
                  {detailQuery.data.status === "ACTIVE" ? (
                    <Power className="size-3" />
                  ) : (
                    <CheckCircle2 className="size-3" />
                  )}
                  {detailQuery.data.status === "ACTIVE"
                    ? "Pasar a DRAFT"
                    : "Activar modelo"}
                </Button>
                {detailQuery.data.status !== "ACTIVE" && (
                  <Button
                    size="xs"
                    variant="destructive"
                    onClick={() => setDeleteName(detailQuery.data!.name)}
                  >
                    <Trash2 className="size-3" />
                    Eliminar
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold">
                Aspectos ({detailQuery.data.aspects.length})
              </h4>
              {detailQuery.data.aspects.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin aspectos.</p>
              ) : (
                <div className="space-y-2">
                  {detailQuery.data.aspects.map((asp) => (
                    <div
                      key={asp.name}
                      className="rounded-lg border border-border/70 p-3 text-xs"
                    >
                      <p className="font-mono font-semibold">
                        {asp.prefixedName ?? asp.name}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {asp.properties.map((p) => (
                          <Badge
                            key={p.name}
                            variant="secondary"
                            className="font-mono text-[10px]"
                          >
                            {p.prefixedName ?? p.name} ({p.dataType})
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
