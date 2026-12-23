import { Hash, Loader2, RotateCcw, Save } from "lucide-react";
import { Controller } from "react-hook-form";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  GLOBAL_SCHEME_VALUE,
  type SitioParametrosTabProps,
} from "@/modules/repositorio/components/sitio-parametros-tab/SitioParametrosTab.shared";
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
    esquemasQuery,
    upsertMutation,
    resetMutation,
    form,
    onSubmit,
    correlativos,
  } = m0;

  return (
    <div className="min-w-0 space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <form onSubmit={onSubmit} className="min-w-0 space-y-4">
        <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">
                Codificación y Correlativos del Sitio
              </h3>
              <p className="text-xs text-muted-foreground">
                Esquema efectivo actual:{" "}
                <span className="font-medium text-foreground">
                  {detalle.esquemaEfectivoNombre ?? "Predeterminado global"}
                </span>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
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
              <Button
                type="submit"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                disabled={upsertMutation.isPending}
              >
                {upsertMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                Guardar configuración
              </Button>
            </div>
          </div>

          <CardContent className="space-y-4 p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <FormField
                label="Esquema de codificación del sitio"
                error={form.formState.errors.esquemaCodificacionId?.message}
              >
                <Controller
                  control={form.control}
                  name="esquemaCodificacionId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="h-9 w-full text-xs">
                        <SelectValue placeholder="Heredar esquema global" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          value={GLOBAL_SCHEME_VALUE}
                          className="text-xs"
                        >
                          Heredar esquema global predeterminado
                        </SelectItem>
                        {(esquemasQuery.data ?? []).map((esq) => (
                          <SelectItem
                            key={esq.id}
                            value={esq.id}
                            className="text-xs"
                          >
                            {esq.nombre} ({esq.codigo})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField label="Alcance de numeración correlativa">
                <Controller
                  control={form.control}
                  name="correlativoPorSitio"
                  render={({ field }) => (
                    <label
                      className={cn(
                        "flex h-9 cursor-pointer items-center justify-between gap-2.5 rounded-md border px-3 transition-colors select-none",
                        field.value
                          ? "border-primary/35 bg-primary/[0.04]"
                          : "border-border/80 bg-background hover:bg-muted/30",
                      )}
                    >
                      <span className="truncate text-xs font-medium text-foreground">
                        Correlativo independiente (SITE:{siteId.toUpperCase()})
                      </span>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </label>
                  )}
                />
              </FormField>
            </div>

            <div className="grid gap-3 border-t border-border/60 pt-4 sm:grid-cols-3">
              <FormField
                label="Prefijo del sitio (opcional)"
                error={form.formState.errors.prefijoSitio?.message}
              >
                <Input
                  {...form.register("prefijoSitio")}
                  placeholder="Ej. GT, PRY-SUR"
                  className="h-9 font-mono text-xs uppercase"
                />
              </FormField>

              <FormField
                label="Prefijo de revisión (override)"
                error={form.formState.errors.prefijoRevisionOverride?.message}
              >
                <Input
                  {...form.register("prefijoRevisionOverride")}
                  placeholder="Heredar del esquema"
                  className="h-9 font-mono text-xs uppercase"
                />
              </FormField>

              <FormField
                label="Dígitos de correlativo (2-8)"
                error={
                  form.formState.errors.digitosCorrelativoOverride?.message
                }
              >
                <Input
                  {...form.register("digitosCorrelativoOverride")}
                  placeholder="Heredar del esquema"
                  inputMode="numeric"
                  className="h-9 text-xs"
                />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <SitioParametrosCard detalle={detalle} form={form} />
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
