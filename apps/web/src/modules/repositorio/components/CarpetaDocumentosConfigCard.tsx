import { Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { ErrorAlert } from "@/components/common";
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
import {
  CampoMetadatoFormDialog,
  type CatCampoDocumentoItem,
  useCamposDocumentoQuery,
} from "@/modules/catalogos";
import { CampoValoresDialog } from "@/modules/repositorio/components/CampoValoresDialog";
import { CarpetaDocumentosConfigForm } from "@/modules/repositorio/components/carpeta-documentos-config-card/CarpetaDocumentosConfigForm";
import { type CarpetaDocumentosConfigCardProps } from "@/modules/repositorio/components/carpeta-documentos-config-card/CarpetaDocumentosConfigCardProps";

export function CarpetaDocumentosConfigCard({
  siteId,
  nodeId,
  folderName,
  config,
  effectiveConfig,
}: CarpetaDocumentosConfigCardProps) {
  const [newFieldOpen, setNewFieldOpen] = useState(false);
  const [editCampo, setEditCampo] = useState<CatCampoDocumentoItem | null>(
    null,
  );
  const [valoresCampo, setValoresCampo] =
    useState<CatCampoDocumentoItem | null>(null);
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO");
  const isInheritedOnly = !config && Boolean(effectiveConfig);

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Campos de documento y metadatos por carpeta
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {config ? (
              <Badge
                variant="outline"
                className="h-5 border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
              >
                Configuración propia
              </Badge>
            ) : isInheritedOnly ? (
              <Badge variant="secondary" className="h-5 text-[10px]">
                Heredada de &ldquo;{effectiveConfig?.inheritedFromName}&rdquo;
              </Badge>
            ) : (
              <Badge variant="outline" className="h-5 text-[10px]">
                Sin configurar
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-[11px]"
              onClick={() => setNewFieldOpen(true)}
            >
              <Plus className="size-3" />
              Nuevo campo
            </Button>
          </div>
        </div>
        <CardDescription className="text-xs">
          Parametriza qué campos de documento (propiedades en Alfresco) son
          visibles, obligatorios y sus valores por defecto en esta carpeta.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {camposQuery.isLoading ? (
          <Skeleton className="h-56 w-full rounded-lg" />
        ) : camposQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(camposQuery.error)} />
        ) : (
          <CarpetaDocumentosConfigForm
            key={`cfg-form-${nodeId}-${config?.updatedAt ?? effectiveConfig?.updatedAt ?? "none"}-${camposQuery.data?.length ?? 0}`}
            siteId={siteId}
            nodeId={nodeId}
            folderName={folderName}
            campos={camposQuery.data ?? []}
            config={config}
            effectiveConfig={effectiveConfig}
            onEditCampo={setEditCampo}
            onValoresCampo={(campo) =>
              // Las opciones de un campo de selección viven en el propio campo.
              campo.tipoControl.startsWith("SELECCION")
                ? setEditCampo(campo)
                : setValoresCampo(campo)
            }
          />
        )}
      </CardContent>

      <CampoMetadatoFormDialog
        open={newFieldOpen}
        defaultAmbito="DOCUMENTO"
        lockAmbito
        onClose={() => setNewFieldOpen(false)}
      />

      {valoresCampo && (
        <CampoValoresDialog
          campo={valoresCampo}
          siteId={siteId}
          onClose={() => setValoresCampo(null)}
        />
      )}

      {editCampo && (
        <CampoMetadatoFormDialog
          key={editCampo.id}
          open
          campo={editCampo}
          onClose={() => setEditCampo(null)}
        />
      )}
    </Card>
  );
}
