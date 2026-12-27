import { Hash, RotateCcw } from "lucide-react";
import { Controller } from "react-hook-form";
import {
  ConfirmDialog,
  ErrorAlert,
  FormField,
  FormSaveBar,
  FormSection,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { type SitioParametrosTabProps } from "@/modules/repositorio/components/sitio-parametros-tab/SitioParametrosTab.shared";
import { useSitioParametrosTabModel } from "@/modules/repositorio/hooks/sitio-parametros-tab/useSitioParametrosTabModel";
import { SitioParametrosCard } from "@/modules/repositorio/components/sitio-parametros-tab/SitioParametrosCard";

export function SitioParametrosTab({
  siteId,
  detalle,
}: SitioParametrosTabProps) {
  const m0 = useSitioParametrosTabModel({ siteId, detalle });
  const {
    resetDialogOpen,
    setResetDialogOpen,
    actionError,
    setActionError,
    upsertMutation,
    resetMutation,
    form,
    onSubmit,
    correlativos,
  } = m0;

  return (
    <div className="min-w-0 space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <form onSubmit={onSubmit} className="min-w-0 space-y-3" noValidate>
        <Card className="min-w-0 gap-0 divide-y divide-border/70 overflow-hidden border-border/80 py-0">
          <FormSection
            title="Numeración correlativa"
            description={
              <>
                Formato del código en uso:{" "}
                <span className="font-medium text-foreground">
                  {detalle.esquemaEfectivoNombre ?? "Predeterminado global"}
                </span>
              </>
            }
          >
            <Controller
              control={form.control}
              name="correlativoPorSitio"
              render={({ field }) => (
                <label
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors select-none",
                    field.value
                      ? "border-primary/35 bg-primary/[0.04]"
                      : "border-border/80 bg-background hover:bg-muted/30",
                  )}
                >
                  <span className="min-w-0 text-xs font-medium text-foreground">
                    Correlativo independiente (SITE:{siteId.toUpperCase()})
                  </span>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </label>
              )}
            />
          </FormSection>

          <FormSection
            title="Prefijos y dígitos"
            description="Deja un campo vacío para heredar el valor del esquema."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField
                label="Prefijo del sitio"
                htmlFor="param-prefijo-sitio"
                hint="Opcional."
                error={form.formState.errors.prefijoSitio?.message}
              >
                <Input
                  {...form.register("prefijoSitio")}
                  id="param-prefijo-sitio"
                  className="h-9 font-mono text-xs uppercase"
                />
              </FormField>

              <FormField
                label="Prefijo de revisión"
                htmlFor="param-prefijo-revision"
                error={form.formState.errors.prefijoRevisionOverride?.message}
              >
                <Input
                  {...form.register("prefijoRevisionOverride")}
                  id="param-prefijo-revision"
                  placeholder="Heredar del esquema"
                  className="h-9 font-mono text-xs uppercase"
                />
              </FormField>

              <FormField
                label="Dígitos de correlativo"
                htmlFor="param-digitos"
                hint="Entre 2 y 8."
                error={
                  form.formState.errors.digitosCorrelativoOverride?.message
                }
              >
                <Input
                  {...form.register("digitosCorrelativoOverride")}
                  id="param-digitos"
                  placeholder="Heredar del esquema"
                  inputMode="numeric"
                  className="h-9 text-xs"
                />
              </FormField>
            </div>
          </FormSection>
        </Card>

        <SitioParametrosCard detalle={detalle} form={form} />

        <FormSaveBar
          isDirty={form.formState.isDirty}
          isSaving={upsertMutation.isPending}
          onDiscard={() => form.reset()}
        >
          {detalle.hasCustomConfig && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setResetDialogOpen(true)}
            >
              <RotateCcw className="size-3.5" />
              Restablecer herencia
            </Button>
          )}
        </FormSaveBar>
      </form>

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Hash className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">
                Correlativos Activos del Sitio
              </h3>
              <p className="text-xs text-muted-foreground">
                Contadores secuenciales generados bajo el alcance de este sitio.
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="h-5 text-[11px] tabular-nums">
            {correlativos.length}
          </Badge>
        </div>
        <CardContent className="p-3 sm:p-4">
          {correlativos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/80 px-4 py-6 text-center text-xs text-muted-foreground">
              Aún no se han reservado correlativos específicos para este sitio.
            </p>
          ) : (
            <Table className="text-xs [&_td]:py-2 [&_th]:h-8.5">
              <TableHeader>
                <TableRow>
                  <TableHead>Esquema</TableHead>
                  <TableHead>Clave compuesta</TableHead>
                  <TableHead className="w-[100px] text-right">
                    Último Nº
                  </TableHead>
                  <TableHead className="w-[160px]">Actualizado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {correlativos.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.esquemaNombre}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {item.claveCompuesta}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {item.ultimoNumero}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(item.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Restablecer configuración del sitio"
        description="Se eliminarán los overrides de parámetros, codificación y notificaciones de este sitio para heredar 100% los valores globales."
        confirmLabel="Restablecer"
        isLoading={resetMutation.isPending}
        onCancel={() => setResetDialogOpen(false)}
        onConfirm={() => {
          resetMutation.mutate(siteId, {
            onSuccess: () => {
              setResetDialogOpen(false);
              toast.success("Configuración restablecida a valores globales");
            },
            onError: (err) => {
              setResetDialogOpen(false);
              setActionError(getApiErrorMessage(err));
            },
          });
        }}
      />
    </div>
  );
}
