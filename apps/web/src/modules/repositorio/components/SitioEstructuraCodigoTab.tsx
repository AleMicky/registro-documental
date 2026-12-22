import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, FileCode2, Loader2, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  type CatEsquemaCodificacionItem,
  useCreateEsquemaCodificacionMutation,
  useDeleteEsquemaCodificacionMutation,
  useEsquemasCodificacionQuery,
} from "@/modules/catalogos";
import { useUpsertSitioConfigMutation } from "../hooks/useSitioConfig";
import type { SitioConfigDetalle } from "../types/sitio-config.types";
import { SitioEsquemaEditorCard } from "./SitioEsquemaEditorCard";

const createSitioEsquemaSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(60, "Máximo 60 caracteres"),
  nombre: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
  prefijoInicial: z.string().trim().max(40, "Máximo 40 caracteres"),
});

type CreateSitioEsquemaValues = z.infer<typeof createSitioEsquemaSchema>;

interface SitioEstructuraCodigoTabProps {
  siteId: string;
  siteTitle: string;
  detalle: SitioConfigDetalle;
}

export function SitioEstructuraCodigoTab({
  siteId,
  siteTitle,
  detalle,
}: SitioEstructuraCodigoTabProps) {
  const esquemasQuery = useEsquemasCodificacionQuery(true, siteId);
  const createMutation = useCreateEsquemaCodificacionMutation();
  const deleteMutation = useDeleteEsquemaCodificacionMutation();
  const upsertSitioMutation = useUpsertSitioConfigMutation();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<CatEsquemaCodificacionItem | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const esquemas = useMemo(
    () => esquemasQuery.data ?? [],
    [esquemasQuery.data],
  );

  const selectedEsquema =
    esquemas.find((e) => e.id === selectedId) ??
    esquemas.find((e) => e.id === detalle.esquemaEfectivoId) ??
    esquemas[0] ??
    null;

  const createForm = useForm<CreateSitioEsquemaValues>({
    resolver: zodResolver(createSitioEsquemaSchema),
    defaultValues: {
      codigo: `${siteId.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_STD`,
      nombre: `Estructura ${siteTitle}`,
      prefijoInicial: siteId.slice(0, 4).toUpperCase(),
    },
  });

  const handleAssignToSite = (esquema: CatEsquemaCodificacionItem) => {
    setActionError(null);
    upsertSitioMutation.mutate(
      {
        siteId,
        payload: { esquemaCodificacionId: esquema.id },
      },
      {
        onSuccess: () => {
          toast.success(
            "Estructura asignada al sitio",
            `"${esquema.nombre}" ahora es la estructura activa de ${siteTitle}.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  };

  const onCreateSubmit = createForm.handleSubmit((values) => {
    setActionError(null);
    const prefijo = values.prefijoInicial.trim().toUpperCase() || "DOC";
    createMutation.mutate(
      {
        codigo: values.codigo,
        nombre: values.nombre,
        siteId,
        separador: "-",
        digitosCorrelativo: 3,
        prefijoRevision: "RV",
        digitosRevision: 2,
        correlativoPorCarpeta: false,
        segmentos: [
          {
            orden: 1,
            tipo: "PREFIJO_FIJO",
            etiqueta: "Prefijo",
            valorFijo: prefijo,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 2,
            tipo: "METADATO",
            etiqueta: "Tipo documental",
            valorFijo: null,
            campoClave: "tipoDocumental",
            usaEnCorrelativo: true,
            obligatorio: true,
          },
          {
            orden: 3,
            tipo: "CORRELATIVO",
            etiqueta: "Correlativo",
            valorFijo: null,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 4,
            tipo: "REVISION",
            etiqueta: "Revisión",
            valorFijo: null,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
        ],
      },
      {
        onSuccess: (created) => {
          setCreateOpen(false);
          setSelectedId(created.id);
          upsertSitioMutation.mutate({
            siteId,
            payload: { esquemaCodificacionId: created.id },
          });
          toast.success(
            "Estructura creada y asignada al sitio",
            created.nombre,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });

  if (esquemasQuery.isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }
  if (esquemasQuery.isError) {
    return <ErrorAlert message={getApiErrorMessage(esquemasQuery.error)} />;
  }

  return (
    <div className="min-w-0 space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
        <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
            <h3 className="truncate text-xs font-semibold text-foreground">
              Estructuras disponibles
            </h3>
            <Button
              type="button"
              size="sm"
              className="h-7 shrink-0 gap-1 px-2 text-[11px]"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="size-3" />
              Nueva
            </Button>
          </div>
          <CardContent className="space-y-1.5 p-2.5">
            {esquemas.map((esq) => {
              const isSelected = selectedEsquema?.id === esq.id;
              const isAssigned = detalle.esquemaEfectivoId === esq.id;
              const isSiteOwned = esq.siteId === siteId;

              return (
                <div
                  key={esq.id}
                  className={cn(
                    "rounded-lg border p-2.5 transition-colors",
                    isSelected
                      ? "border-primary/40 bg-primary/[0.06]"
                      : "border-border/60 bg-background hover:bg-muted/40",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(esq.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {esq.nombre}
                      </span>
                      <Badge
                        variant={isSiteOwned ? "default" : "secondary"}
                        className="h-4.5 shrink-0 px-1.5 text-[10px]"
                      >
                        {isSiteOwned ? "Sitio" : "Global"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {esq.codigo}
                    </p>
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-border/50 pt-2">
                    {isAssigned ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" />
                        Activa en sitio
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6.5 px-2 text-[11px]"
                        disabled={upsertSitioMutation.isPending}
                        onClick={() => handleAssignToSite(esq)}
                      >
                        Usar en este sitio
                      </Button>
                    )}

                    {isSiteOwned && !esq.esPredeterminado && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-6.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleting(esq)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="min-w-0">
          {selectedEsquema ? (
            <SitioEsquemaEditorCard
              key={selectedEsquema.id}
              esquema={selectedEsquema}
            />
          ) : (
            <Card className="border-border/80 py-0">
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <FileCode2 className="size-6 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  Crea una estructura de código para este sitio.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Nueva estructura de código para {siteTitle}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Se creará vinculada a este sitio y se asignará como su estructura
              activa.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onCreateSubmit} className="space-y-3">
            <FormField
              label="Código único"
              required
              error={createForm.formState.errors.codigo?.message}
            >
              <Input
                {...createForm.register("codigo")}
                className="h-9 font-mono text-xs uppercase"
              />
            </FormField>
            <FormField
              label="Nombre descriptivo"
              required
              error={createForm.formState.errors.nombre?.message}
            >
              <Input {...createForm.register("nombre")} className="h-9 text-xs" />
            </FormField>
            <FormField
              label="Prefijo fijo inicial"
              error={createForm.formState.errors.prefijoInicial?.message}
            >
              <Input
                {...createForm.register("prefijoInicial")}
                placeholder="Ej. EC, GG, PRY"
                className="h-9 font-mono text-xs uppercase"
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Crear y activar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar estructura de código"
        description={
          deleting
            ? `¿Desea eliminar la estructura "${deleting.nombre}" (${deleting.codigo})?`
            : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Estructura eliminada", deleting.nombre);
              if (selectedId === deleting.id) setSelectedId(null);
              setDeleting(null);
            },
            onError: (err) => {
              setActionError(getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
