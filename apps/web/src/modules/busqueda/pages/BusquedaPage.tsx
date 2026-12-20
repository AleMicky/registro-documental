import { zodResolver } from "@hookform/resolvers/zod";
import {
  Download,
  ExternalLink,
  Eye,
  FileSearch,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  DataTableCard,
  EmptyState,
  ErrorAlert,
  PageHeader,
  StatusBadge,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { useAreasQuery, useTiposDocumentalesQuery } from "@/modules/catalogos";
import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
  buscarDocumentosSchema,
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_CONFIDENCIALIDADES,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
  DOCUMENTO_ESTADOS,
  type DocumentoConfidencialidad,
  type DocumentoEstado,
  DocumentoPreviewDialog,
  downloadDocumento,
  type PreviewDocumentTarget,
  TIPOS_DOCUMENTALES,
  useBuscarDocumentosQuery,
} from "@/modules/documentos";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";

const ALL_VALUE = "ALL";

export function BusquedaPage() {
  const [appliedParams, setAppliedParams] = useState<BuscarDocumentosParams>({});
  const [hasSearched, setHasSearched] = useState(false);
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const expedientesQuery = useExpedientesSelectorQuery();
  const expedientes = expedientesQuery.data?.data ?? [];
  const areasQuery = useAreasQuery(true);
  const tiposQuery = useTiposDocumentalesQuery(true);
  const catalogAreas = areasQuery.data ?? [];
  const catalogTipos = tiposQuery.data ?? [];

  const form = useForm<BuscarDocumentosFormValues>({
    resolver: zodResolver(buscarDocumentosSchema),
    defaultValues: {
      q: "",
      area: "",
      tipoDocumental: ALL_VALUE,
      confidencialidad: ALL_VALUE,
      estado: ALL_VALUE,
      expedienteId: ALL_VALUE,
    },
  });

  const searchQuery = useBuscarDocumentosQuery(appliedParams, hasSearched);

  const handleSubmit = (values: BuscarDocumentosFormValues) => {
    setActionError(null);
    setAppliedParams({
      q: values.q || undefined,
      area: values.area || undefined,
      tipoDocumental:
        values.tipoDocumental !== ALL_VALUE ? values.tipoDocumental : undefined,
      confidencialidad:
        values.confidencialidad !== ALL_VALUE
          ? (values.confidencialidad as DocumentoConfidencialidad)
          : undefined,
      estado:
        values.estado !== ALL_VALUE
          ? (values.estado as DocumentoEstado)
          : undefined,
      expedienteId:
        values.expedienteId !== ALL_VALUE ? values.expedienteId : undefined,
    });
    setHasSearched(true);
  };

  const handleReset = () => {
    form.reset({
      q: "",
      area: "",
      tipoDocumental: ALL_VALUE,
      confidencialidad: ALL_VALUE,
      estado: ALL_VALUE,
      expedienteId: ALL_VALUE,
    });
    setAppliedParams({});
    setHasSearched(false);
    setActionError(null);
  };

  const items = searchQuery.data?.items ?? [];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Búsqueda Global"
        description="Busca dentro del contenido de documentos (OCR / OpenSearch) combinado con filtros de ficha documental."
        badge={<AlfrescoStatusBadge />}
      />

      {actionError && <ErrorAlert message={actionError} />}

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Buscar texto dentro de PDFs, Word, escaneados (OCR), código o título..."
                  {...form.register("q")}
                />
              </div>
              <Button type="submit" disabled={searchQuery.isFetching}>
                <Search className="mr-2 size-4" />
                Buscar
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                <RotateCcw className="mr-1.5 size-4" />
                Limpiar
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Área</Label>
                {catalogAreas.length > 0 ? (
                  <Controller
                    control={form.control}
                    name="area"
                    render={({ field }) => (
                      <Select
                        value={field.value || ALL_VALUE}
                        onValueChange={(v) =>
                          field.onChange(v === ALL_VALUE ? "" : v)
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL_VALUE}>Todas</SelectItem>
                          {catalogAreas.map((a) => (
                            <SelectItem key={a.id} value={a.nombre}>
                              {a.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : (
                  <Input
                    placeholder="Ej. Gerencia Legal"
                    {...form.register("area")}
                  />
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Tipo documental
                </Label>
                <Controller
                  control={form.control}
                  name="tipoDocumental"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                        {catalogTipos.length > 0
                          ? catalogTipos.map((t) => (
                              <SelectItem key={t.id} value={t.codigo}>
                                {t.nombre}
                              </SelectItem>
                            ))
                          : TIPOS_DOCUMENTALES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Confidencialidad
                </Label>
                <Controller
                  control={form.control}
                  name="confidencialidad"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE}>Todas</SelectItem>
                        {DOCUMENTO_CONFIDENCIALIDADES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {DOCUMENTO_CONFIDENCIALIDAD_LABELS[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Estado</Label>
                <Controller
                  control={form.control}
                  name="estado"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                        {DOCUMENTO_ESTADOS.map((e) => (
                          <SelectItem key={e} value={e}>
                            {DOCUMENTO_ESTADO_LABELS[e]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Expediente
                </Label>
                <Controller
                  control={form.control}
                  name="expedienteId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                        {expedientes.map((exp) => (
                          <SelectItem key={exp.id} value={exp.id}>
                            {exp.codigo} — {exp.titulo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {!hasSearched ? (
        <Card>
          <CardContent className="py-12">
            <EmptyState
              icon={<FileSearch className="size-10" />}
              title="Inicia una búsqueda global"
              description="Ingresa palabras clave (busca incluso dentro de PDFs escaneados con OCR) o combina filtros de área, tipo documental y confidencialidad."
            />
          </CardContent>
        </Card>
      ) : (
        <DataTableCard
          title="Resultados de búsqueda"
          description={
            searchQuery.isLoading
              ? "Consultando índice OpenSearch y fichas documentales..."
              : `${items.length} documento(s) encontrado(s)${
                  searchQuery.data?.usedFullText
                    ? " · Incluye búsqueda de contenido (Full-Text / OCR)"
                    : ""
                }`
          }
          isLoading={searchQuery.isLoading}
          errorMessage={
            searchQuery.isError ? getApiErrorMessage(searchQuery.error) : null
          }
        >
          {items.length === 0 ? (
            <EmptyState
              icon={<FileSearch className="size-10" />}
              title="Sin coincidencias"
              description="Prueba con otras palabras clave o amplía los filtros seleccionados."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Documento</TableHead>
                  <TableHead>Ficha</TableHead>
                  <TableHead>Origen</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const doc = item.documento;
                  return (
                    <TableRow key={item.alfrescoNodeId}>
                      <TableCell className="whitespace-normal break-words">
                        <div className="font-medium">
                          {doc ? doc.titulo : item.nombreArchivo}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {doc?.codigo && (
                            <span className="font-mono">{doc.codigo}</span>
                          )}
                          <span>{item.nombreArchivo}</span>
                          <Badge variant="outline" className="h-5 font-mono text-[10px]">
                            v{item.versionLabel}
                          </Badge>
                          <span>{formatBytes(item.tamanoBytes)}</span>
                        </div>
                        {item.alfrescoPath && (
                          <div className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                            {item.alfrescoPath}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {doc ? (
                          <div className="flex flex-wrap gap-1">
                            {doc.area && (
                              <Badge variant="outline" className="text-[11px]">
                                {doc.area}
                              </Badge>
                            )}
                            {doc.tipoDocumental && (
                              <Badge variant="outline" className="text-[11px]">
                                {doc.tipoDocumental}
                              </Badge>
                            )}
                            {doc.confidencialidad && (
                              <Badge
                                variant={
                                  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS[
                                    doc.confidencialidad
                                  ]
                                }
                                className="text-[11px]"
                              >
                                {
                                  DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                                    doc.confidencialidad
                                  ]
                                }
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline" className="text-[11px]">
                            Sin ficha
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.source === "fulltext" ? "secondary" : "outline"
                          }
                          className="text-[10px]"
                        >
                          {item.source === "fulltext" ? (
                            <>
                              <Sparkles className="mr-1 size-3" />
                              Full-Text / OCR
                            </>
                          ) : (
                            "Metadatos"
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {doc ? (
                          <StatusBadge
                            value={doc.estado}
                            labels={DOCUMENTO_ESTADO_LABELS}
                            variants={DOCUMENTO_ESTADO_VARIANTS}
                          />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs"
                            onClick={() =>
                              setPreviewTarget({
                                nodeId: item.alfrescoNodeId,
                                fileName: item.nombreArchivo,
                                title: doc?.titulo ?? item.nombreArchivo,
                                mimeType: item.mimeType,
                                shareUrl: item.shareUrl,
                              })
                            }
                          >
                            <Eye className="mr-1 size-3.5" />
                            Ver
                          </Button>
                          {doc && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 px-2.5 text-xs"
                              disabled={downloadingId === doc.id}
                              onClick={() => {
                                setDownloadingId(doc.id);
                                void downloadDocumento(doc)
                                  .catch((err) =>
                                    setActionError(getApiErrorMessage(err)),
                                  )
                                  .finally(() => setDownloadingId(null));
                              }}
                            >
                              <Download className="mr-1 size-3.5" />
                              Descargar
                            </Button>
                          )}
                          <Button
                            asChild
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-xs"
                          >
                            <a
                              href={item.shareUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Abrir en Share"
                            >
                              <ExternalLink className="size-3.5" />
                            </a>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </DataTableCard>
      )}

      <DocumentoPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </section>
  );
}
