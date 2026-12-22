import { zodResolver } from "@hookform/resolvers/zod";
import { Hash, Loader2, RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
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
import { useEsquemasCodificacionQuery } from "@/modules/catalogos";
import {
  useResetSitioConfigMutation,
  useSitioCorrelativosQuery,
  useUpsertSitioConfigMutation,
} from "../hooks/useSitioConfig";
import {
  type SitioParametrosFormValues,
  sitioParametrosFormSchema,
} from "../schemas/sitio-config.schema";
import type { SitioConfigDetalle } from "../types/sitio-config.types";

const GLOBAL_SCHEME_VALUE = "__GLOBAL__";

interface SitioParametrosTabProps {
  siteId: string;
  detalle: SitioConfigDetalle;
}

export function SitioParametrosTab({
  siteId,
  detalle,
}: SitioParametrosTabProps) {
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const esquemasQuery = useEsquemasCodificacionQuery(true);
  const correlativosQuery = useSitioCorrelativosQuery(siteId);
  const upsertMutation = useUpsertSitioConfigMutation();
  const resetMutation = useResetSitioConfigMutation();

  const form = useForm<SitioParametrosFormValues>({
    resolver: zodResolver(sitioParametrosFormSchema),
    defaultValues: {
      esquemaCodificacionId:
        detalle.config?.esquemaCodificacionId ?? GLOBAL_SCHEME_VALUE,
      correlativoPorSitio: detalle.config?.correlativoPorSitio ?? false,
      prefijoSitio: detalle.config?.prefijoSitio ?? "",
      prefijoRevisionOverride: detalle.config?.prefijoRevisionOverride ?? "",
      digitosCorrelativoOverride:
        detalle.config?.digitosCorrelativoOverride != null
          ? String(detalle.config.digitosCorrelativoOverride)
          : "",
      parametrosOverride: detalle.config?.parametrosOverride ?? {},
    },
  });

  useEffect(() => {
    form.reset({
      esquemaCodificacionId:
        detalle.config?.esquemaCodificacionId ?? GLOBAL_SCHEME_VALUE,
      correlativoPorSitio: detalle.config?.correlativoPorSitio ?? false,
      prefijoSitio: detalle.config?.prefijoSitio ?? "",
      prefijoRevisionOverride: detalle.config?.prefijoRevisionOverride ?? "",
      digitosCorrelativoOverride:
        detalle.config?.digitosCorrelativoOverride != null
          ? String(detalle.config.digitosCorrelativoOverride)
          : "",
      parametrosOverride: detalle.config?.parametrosOverride ?? {},
    });
  }, [detalle, form]);

  const onSubmit = form.handleSubmit((values) => {
    setActionError(null);
    const cleanedOverrides: Record<string, string> = {};
    for (const [key, val] of Object.entries(values.parametrosOverride)) {
      if (val.trim()) cleanedOverrides[key] = val.trim();
    }

    upsertMutation.mutate(
      {
        siteId,
        payload: {
          esquemaCodificacionId:
            values.esquemaCodificacionId === GLOBAL_SCHEME_VALUE
              ? null
              : values.esquemaCodificacionId,
          correlativoPorSitio: values.correlativoPorSitio,
          prefijoSitio: values.prefijoSitio.trim() || null,
          prefijoRevisionOverride:
            values.prefijoRevisionOverride.trim() || null,
          digitosCorrelativoOverride: values.digitosCorrelativoOverride.trim()
            ? Number.parseInt(values.digitosCorrelativoOverride.trim(), 10)
            : null,
          parametrosOverride: cleanedOverrides,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Parámetros del sitio guardados",
            "Los cambios aplicarán a la codificación y documentos del sitio.",
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });

  const correlativos = correlativosQuery.data ?? [];

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <form onSubmit={onSubmit} className="space-y-4">
        <Card className="gap-0 border-border/80 py-0">
          <CardHeader className="flex flex-col gap-2 border-b border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">
                Codificación y Correlativos del Sitio
              </CardTitle>
              <CardDescription className="text-xs">
                Esquema efectivo actual:{" "}
                <span className="font-medium text-foreground">
                  {detalle.esquemaEfectivoNombre ?? "Predeterminado global"}
                </span>
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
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
          </CardHeader>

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
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Heredar esquema global" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={GLOBAL_SCHEME_VALUE} className="text-xs">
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

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Correlativo independiente por sitio
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Inicia una secuencia propia (SITE:{siteId.toUpperCase()})
                    sin mezclarse con otros sitios.
                  </p>
                </div>
                <Controller
                  control={form.control}
                  name="correlativoPorSitio"
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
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

        <Card className="gap-0 border-border/80 py-0">
          <CardHeader className="border-b border-border/70 px-4 py-3">
            <CardTitle className="text-sm font-semibold">
              Parámetros del Sitio (Override sobre Global)
            </CardTitle>
            <CardDescription className="text-xs">
              Deja vacío el campo de sitio para heredar automáticamente el valor
              global configurado en Catálogos.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Parámetro</TableHead>
                  <TableHead className="text-xs">Valor global</TableHead>
                  <TableHead className="text-xs">Override del sitio</TableHead>
                  <TableHead className="w-[110px] text-xs">Origen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detalle.parametrosResueltos.map((param) => (
                  <TableRow key={param.clave}>
                    <TableCell className="py-2">
                      <p className="font-mono text-xs font-medium">
                        {param.clave}
                      </p>
                      {param.descripcion && (
                        <p className="text-[11px] text-muted-foreground">
                          {param.descripcion}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="py-2 font-mono text-xs text-muted-foreground">
                      {param.valorGlobal}
                    </TableCell>
                    <TableCell className="py-2">
                      <Input
                        {...form.register(`parametrosOverride.${param.clave}`)}
                        placeholder={`Heredar (${param.valorGlobal})`}
                        className="h-8 font-mono text-xs"
                      />
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge
                        variant={param.esOverride ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {param.esOverride ? "Sitio" : "Global"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </form>

      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Hash className="size-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold">
                Correlativos Activos del Sitio
              </CardTitle>
              <CardDescription className="text-xs">
                Contadores secuenciales generados bajo el alcance de este sitio.
              </CardDescription>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs tabular-nums">
            {correlativos.length}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          {correlativos.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              Aún no se han reservado correlativos específicos para este sitio.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Esquema</TableHead>
                  <TableHead className="text-xs">Clave compuesta</TableHead>
                  <TableHead className="text-right text-xs">Último Nº</TableHead>
                  <TableHead className="text-xs">Actualizado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {correlativos.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="py-2 text-xs font-medium">
                      {item.esquemaNombre}
                    </TableCell>
                    <TableCell className="py-2 font-mono text-[11px]">
                      {item.claveCompuesta}
                    </TableCell>
                    <TableCell className="py-2 text-right font-mono text-xs font-semibold tabular-nums">
                      {item.ultimoNumero}
                    </TableCell>
                    <TableCell className="py-2 text-xs text-muted-foreground">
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
