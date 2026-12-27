import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { buildAccesoRows } from "@/modules/repositorio/components/sitio-accesos/acceso.utils";
import { CarpetaAccesoModo } from "@/modules/repositorio/components/sitio-accesos/CarpetaAccesoModo";
import { CarpetaAccesoTabla } from "@/modules/repositorio/components/sitio-accesos/CarpetaAccesoTabla";
import { type SitioFolderAclCardProps } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCard.shared";
import { SitioFolderAclCardSelect } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCardSelect";
import { useSitioFolderAclCardModel } from "@/modules/repositorio/hooks/sitio-folder-acl-card/useSitioFolderAclCardModel";
import { useSitioDetalleQuery } from "@/modules/repositorio/hooks/useSitios";

type CarpetaAccesoPanelProps = SitioFolderAclCardProps & { siteId: string };

export function CarpetaAccesoPanel({
  siteId,
  nodeId,
  folderLabel,
  autoridades,
}: CarpetaAccesoPanelProps) {
  const [wantsCustom, setWantsCustom] = useState(false);
  const detalleQuery = useSitioDetalleQuery(siteId);
  const {
    permsQuery,
    updatePermsMutation,
    isInheritanceEnabled,
    setIsInheritanceEnabled,
    localEntries,
    setLocalEntries,
    dirty,
    setDirty,
    actionError,
    authorityKind,
    setAuthorityKind,
    authorityOptions,
    addRuleForm,
    handleAddRule,
    handleSave,
  } = useSitioFolderAclCardModel({ nodeId, folderLabel, autoridades });

  if (permsQuery.isLoading || detalleQuery.isLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }
  const error = permsQuery.error ?? detalleQuery.error;
  if (error || !permsQuery.data || !detalleQuery.data) {
    return <ErrorAlert message={getApiErrorMessage(error)} />;
  }

  const saved = permsQuery.data;
  const isCustom =
    wantsCustom || !isInheritanceEnabled || localEntries.length > 0;
  const rows = buildAccesoRows({
    inherited: isInheritanceEnabled ? saved.inherited : [],
    local: localEntries,
    detalle: detalleQuery.data,
    autoridades,
  });

  const handleInherit = () => {
    setWantsCustom(false);
    setIsInheritanceEnabled(true);
    setLocalEntries([]);
    setDirty(!saved.isInheritanceEnabled || saved.locallySet.length > 0);
  };

  return (
    <div className="min-w-0 space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">
          <h3 className="min-w-0 text-sm font-semibold text-foreground">
            {folderLabel}: ¿quién tiene acceso?
          </h3>
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            disabled={!dirty || updatePermsMutation.isPending}
            onClick={handleSave}
          >
            {updatePermsMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Guardar cambios
          </Button>
        </div>

        <CardContent className="space-y-4 p-4">
          <CarpetaAccesoModo
            isCustom={isCustom}
            onInherit={handleInherit}
            onCustomize={() => setWantsCustom(true)}
          />

          {isCustom && (
            <>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5">
                <span className="min-w-0 text-xs">
                  <span className="block font-medium text-foreground">
                    Mantener también los accesos heredados
                  </span>
                  <span className="block text-muted-foreground">
                    {isInheritanceEnabled
                      ? "Las reglas de esta carpeta se suman a las heredadas."
                      : "Solo valen las reglas de esta carpeta. Incluya a quien la administra para que no pierda el acceso."}
                  </span>
                </span>
                <Switch
                  checked={isInheritanceEnabled}
                  onCheckedChange={(checked) => {
                    setWantsCustom(true);
                    setIsInheritanceEnabled(checked);
                    setDirty(true);
                  }}
                />
              </label>

              <SitioFolderAclCardSelect
                handleAddRule={handleAddRule}
                setAuthorityKind={setAuthorityKind}
                addRuleForm={addRuleForm}
                authorityKind={authorityKind}
                authorityOptions={authorityOptions}
              />
            </>
          )}

          <CarpetaAccesoTabla
            rows={rows}
            onRemove={(index) => {
              setWantsCustom(true);
              setLocalEntries((prev) => prev.filter((_, i) => i !== index));
              setDirty(true);
            }}
          />
          {isInheritanceEnabled && !saved.isInheritanceEnabled && (
            <p className="text-xs text-muted-foreground">
              Los accesos heredados se mostrarán después de guardar.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
