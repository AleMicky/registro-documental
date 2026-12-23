import {
  FolderKanban,
  Loader2,
  Lock,
  LockOpen,
  Save,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { Controller } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { type SitioFolderAclCardProps } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCard.shared";
import { useSitioFolderAclCardModel } from "@/modules/repositorio/hooks/sitio-folder-acl-card/useSitioFolderAclCardModel";
import { SitioFolderAclCardSelect } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCardSelect";

export function SitioFolderAclCard({
  nodeId,
  folderLabel,
  autoridades,
}: SitioFolderAclCardProps) {
  const m0 = useSitioFolderAclCardModel({ nodeId, folderLabel, autoridades });
  const {
    permsQuery,
    updatePermsMutation,
    plantillasQuery,
    applyPlantillaMutation,
    isInheritanceEnabled,
    setIsInheritanceEnabled,
    localEntries,
    setLocalEntries,
    dirty,
    setDirty,
    templateDialogOpen,
    setTemplateDialogOpen,
    actionError,
    authorityKind,
    setAuthorityKind,
    authorityOptions,
    addRuleForm,
    plantillaForm,
    handleAddRule,
    handleSave,
    handleApplyPlantilla,
  } = m0;

  if (permsQuery.isLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }
  if (permsQuery.isError) {
    return <ErrorAlert message={getApiErrorMessage(permsQuery.error)} />;
  }

  const inherited = permsQuery.data?.inherited ?? [];

  return (
    <div className="min-w-0 space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Permisos ACL y Herencia
            </h3>
            <p className="text-xs text-muted-foreground">
              Controla qué grupos y usuarios de Keycloak acceden a{" "}
              <span className="font-medium text-foreground">{folderLabel}</span>
              .
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setTemplateDialogOpen(true)}
            >
              <FolderKanban className="size-3.5" />
              Aplicar plantilla ACL
            </Button>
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
              Guardar ACL
            </Button>
          </div>
        </div>

        <CardContent className="space-y-4 p-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {isInheritanceEnabled ? (
                <LockOpen className="size-4 shrink-0 text-emerald-600" />
              ) : (
                <Lock className="size-4 shrink-0 text-amber-600" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">
                  Heredar permisos de la carpeta padre
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {isInheritanceEnabled
                    ? `Heredando ${inherited.length} regla(s) desde niveles superiores.`
                    : "Herencia desactivada: solo aplican los permisos locales."}
                </p>
              </div>
            </div>
            <Switch
              checked={isInheritanceEnabled}
              onCheckedChange={(checked) => {
                setIsInheritanceEnabled(checked);
                setDirty(true);
              }}
            />
          </div>

          <SitioFolderAclCardSelect
            handleAddRule={handleAddRule}
            setAuthorityKind={setAuthorityKind}
            addRuleForm={addRuleForm}
            authorityKind={authorityKind}
            authorityOptions={authorityOptions}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">
                Permisos locales
              </p>
              <Badge
                variant="secondary"
                className="h-5 text-[10px] tabular-nums"
              >
                {localEntries.length}
              </Badge>
            </div>

            {localEntries.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border/80 px-3 py-5 text-center text-xs text-muted-foreground">
                No hay reglas locales definidas en esta carpeta.
              </p>
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border/70">
                {localEntries.map((entry, idx) => {
                  const isGroup = entry.authorityId.startsWith("GROUP_");
                  return (
                    <div
                      key={`${entry.authorityId}-${entry.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {isGroup ? (
                          <Users className="size-3.5 shrink-0 text-primary" />
                        ) : (
                          <User className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate font-mono text-[11px]">
                          {entry.authorityId}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">
                          {entry.name}
                        </Badge>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setLocalEntries((prev) =>
                              prev.filter((_, i) => i !== idx),
                            );
                            setDirty(true);
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Aplicar plantilla de carpetas y ACL
            </DialogTitle>
            <DialogDescription className="text-xs">
              Crea la estructura predefinida dentro de{" "}
              <span className="font-medium text-foreground">{folderLabel}</span>
              .
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApplyPlantilla} className="space-y-4">
            <FormField
              label="Plantilla"
              required
              error={plantillaForm.formState.errors.plantillaId?.message}
            >
              <Controller
                control={plantillaForm.control}
                name="plantillaId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue placeholder="Seleccionar plantilla..." />
                    </SelectTrigger>
                    <SelectContent>
                      {(plantillasQuery.data ?? []).map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-xs">
                          {p.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTemplateDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={applyPlantillaMutation.isPending}
              >
                {applyPlantillaMutation.isPending && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Aplicar plantilla
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
