import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  History,
  Loader2,
  Search,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import {
  checkAlfrescoHealth,
  createDocumento,
  deleteDocumento,
  downloadDocumento,
  formatBytes,
  listDocumentos,
  listDocumentoVersions,
  uploadDocumentoVersion,
  type Documento,
  type DocumentoEstado,
} from "@/services/documentos.service";
import { listExpedientes } from "@/services/expedientes.service";

const DOC_ESTADOS: DocumentoEstado[] = ["ACTIVO", "ARCHIVADO", "ANULADO"];

const DOC_ESTADO_LABELS: Record<DocumentoEstado, string> = {
  ACTIVO: "Activo",
  ARCHIVADO: "Archivado",
  ANULADO: "Anulado",
};

const DOC_ESTADO_VARIANTS: Record<
  DocumentoEstado,
  "default" | "secondary" | "outline" | "destructive"
> = {
  ACTIVO: "default",
  ARCHIVADO: "secondary",
  ANULADO: "destructive",
};

const TIPOS_DOCUMENTALES = [
  "RESOLUCION",
  "INFORME",
  "CONTRATO",
  "CARTA",
  "ACTA",
  "MEMORANDUM",
  "OTRO",
];

export function DocumentosPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialExpedienteId = searchParams.get("expedienteId") ?? "ALL";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<string>("ALL");
  const [expedienteFilter, setExpedienteFilter] = useState<string>(
    initialExpedienteId,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Upload new document dialog state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitulo, setUploadTitulo] = useState("");
  const [uploadCodigo, setUploadCodigo] = useState("");
  const [uploadTipo, setUploadTipo] = useState("NONE");
  const [uploadExpedienteId, setUploadExpedienteId] = useState<string>(
    initialExpedienteId === "ALL" ? "NONE" : initialExpedienteId,
  );
  const [uploadDescripcion, setUploadDescripcion] = useState("");

  // New version dialog state
  const [versionTarget, setVersionTarget] = useState<Documento | null>(null);
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionMajor, setVersionMajor] = useState(false);
  const [versionComment, setVersionComment] = useState("");

  // History dialog state
  const [historyTarget, setHistoryTarget] = useState<Documento | null>(null);

  const alfrescoHealthQuery = useQuery({
    queryKey: ["alfresco", "health"],
    queryFn: checkAlfrescoHealth,
    retry: false,
    staleTime: 30_000,
  });

  const expedientesQuery = useQuery({
    queryKey: ["expedientes", "selector"],
    queryFn: () => listExpedientes({ page: 1, limit: 100 }),
    staleTime: 60_000,
  });

  const documentosQuery = useQuery({
    queryKey: [
      "documentos",
      { page, search, estadoFilter, expedienteFilter },
    ],
    queryFn: () =>
      listDocumentos({
        page,
        limit: 15,
        search: search.trim() || undefined,
        estado:
          estadoFilter === "ALL"
            ? undefined
            : (estadoFilter as DocumentoEstado),
        expedienteId:
          expedienteFilter === "ALL" ? undefined : expedienteFilter,
      }),
  });

  const versionsQuery = useQuery({
    queryKey: ["documentos", historyTarget?.id, "versions"],
    queryFn: () => listDocumentoVersions(historyTarget!.id),
    enabled: Boolean(historyTarget),
  });

  const uploadMutation = useMutation({
    mutationFn: createDocumento,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      resetUploadForm();
      setIsUploadOpen(false);
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const versionMutation = useMutation({
    mutationFn: ({
      id,
      file,
      majorVersion,
      comment,
    }: {
      id: string;
      file: File;
      majorVersion: boolean;
      comment?: string;
    }) => uploadDocumentoVersion(id, { file, majorVersion, comment }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      setVersionTarget(null);
      setVersionFile(null);
      setVersionMajor(false);
      setVersionComment("");
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDocumento(id, false),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const resetUploadForm = () => {
    setUploadFile(null);
    setUploadTitulo("");
    setUploadCodigo("");
    setUploadTipo("NONE");
    setUploadExpedienteId(
      expedienteFilter === "ALL" ? "NONE" : expedienteFilter,
    );
    setUploadDescripcion("");
  };

  const handleUploadSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!uploadFile) {
      setActionError("Seleccione un archivo para subir.");
      return;
    }
    if (!uploadTitulo.trim()) {
      setActionError("El título del documento es obligatorio.");
      return;
    }

    setActionError(null);
    uploadMutation.mutate({
      file: uploadFile,
      titulo: uploadTitulo.trim(),
      codigo: uploadCodigo.trim() || undefined,
      tipoDocumental: uploadTipo === "NONE" ? undefined : uploadTipo,
      expedienteId:
        uploadExpedienteId === "NONE" ? undefined : uploadExpedienteId,
      descripcion: uploadDescripcion.trim() || undefined,
    });
  };

  const handleVersionSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!versionTarget || !versionFile) {
      setActionError("Seleccione el archivo de la nueva versión.");
      return;
    }

    setActionError(null);
    versionMutation.mutate({
      id: versionTarget.id,
      file: versionFile,
      majorVersion: versionMajor,
      comment: versionComment.trim() || undefined,
    });
  };

  const handleDownload = async (doc: Documento) => {
    setActionError(null);
    setDownloadingId(doc.id);
    try {
      await downloadDocumento(doc);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = (doc: Documento) => {
    const confirmed = window.confirm(
      `¿Eliminar el documento "${doc.titulo}" y mover su archivo en Alfresco a la papelera?`,
    );
    if (confirmed) {
      deleteMutation.mutate(doc.id);
    }
  };

  const handleExpedienteFilterChange = (value: string) => {
    setExpedienteFilter(value);
    setPage(1);
    if (value === "ALL") {
      searchParams.delete("expedienteId");
    } else {
      searchParams.set("expedienteId", value);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const items = documentosQuery.data?.data ?? [];
  const meta = documentosQuery.data?.meta;
  const expedientes = expedientesQuery.data?.data ?? [];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Documentos
            </h1>
            {alfrescoHealthQuery.data?.status === "up" && (
              <Badge variant="outline" className="gap-1 text-emerald-600">
                <CheckCircle2 className="size-3.5" />
                Alfresco conectado
              </Badge>
            )}
            {alfrescoHealthQuery.data?.status === "down" && (
              <Badge variant="destructive" className="gap-1">
                <WifiOff className="size-3.5" />
                Alfresco desconectado
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta, carga, descarga y versionado documental respaldado en
            Alfresco.
          </p>
        </div>

        <Button
          onClick={() => {
            setActionError(null);
            resetUploadForm();
            setIsUploadOpen(true);
          }}
        >
          <Upload className="mr-2 size-4" />
          Subir documento
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">Repositorio documental</CardTitle>
              <CardDescription>
                {meta
                  ? `${meta.total} documento(s) registrado(s)`
                  : "Cargando documentos..."}
              </CardDescription>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar código, título o archivo..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-8"
                />
              </div>

              <Select
                value={expedienteFilter}
                onValueChange={handleExpedienteFilterChange}
              >
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue placeholder="Filtrar expediente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos los expedientes</SelectItem>
                  {expedientes.map((exp) => (
                    <SelectItem key={exp.id} value={exp.id}>
                      {exp.codigo} — {exp.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={estadoFilter}
                onValueChange={(value) => {
                  setEstadoFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos</SelectItem>
                  {DOC_ESTADOS.map((estado) => (
                    <SelectItem key={estado} value={estado}>
                      {DOC_ESTADO_LABELS[estado]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {documentosQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : documentosQuery.isError ? (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{getApiErrorMessage(documentosQuery.error)}</span>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-3 size-10 text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">
                No se encontraron documentos
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sube un archivo para registrarlo en la base de datos y guardarlo
                en Alfresco.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Documento</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Expediente
                      </TableHead>
                      <TableHead className="hidden sm:table-cell">
                        Tipo
                      </TableHead>
                      <TableHead>Versión</TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Tamaño
                      </TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {doc.titulo}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {doc.codigo && (
                              <span className="font-mono">{doc.codigo}</span>
                            )}
                            <span className="max-w-[240px] truncate">
                              {doc.nombreArchivo}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                          {doc.expediente ? (
                            <span className="font-mono">
                              {doc.expediente.codigo}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="hidden text-xs sm:table-cell">
                          {doc.tipoDocumental ?? "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono text-xs">
                            v{doc.versionLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                          {formatBytes(doc.tamanoBytes)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={DOC_ESTADO_VARIANTS[doc.estado]}>
                            {DOC_ESTADO_LABELS[doc.estado]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => void handleDownload(doc)}
                              disabled={downloadingId === doc.id}
                              title="Descargar desde Alfresco"
                            >
                              {downloadingId === doc.id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Download className="size-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setActionError(null);
                                setVersionTarget(doc);
                                setVersionFile(null);
                                setVersionMajor(false);
                                setVersionComment("");
                              }}
                              title="Subir nueva versión"
                            >
                              <FileUp className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setHistoryTarget(doc)}
                              title="Historial de versiones"
                            >
                              <History className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(doc)}
                              disabled={deleteMutation.isPending}
                              title="Eliminar documento"
                            >
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Página {meta.page} de {meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog Subir Documento */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Subir documento</DialogTitle>
            <DialogDescription>
              El archivo se almacenará en Alfresco y sus metadatos en
              PostgreSQL.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="doc-file">Archivo</Label>
              <Input
                id="doc-file"
                type="file"
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  setUploadFile(selected);
                  if (selected && !uploadTitulo.trim()) {
                    setUploadTitulo(selected.name.replace(/\.[^.]+$/, ""));
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-titulo">Título</Label>
              <Input
                id="doc-titulo"
                placeholder="Resolución Administrativa N° 045/2026"
                value={uploadTitulo}
                onChange={(e) => setUploadTitulo(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="doc-codigo">Código (opcional)</Label>
                <Input
                  id="doc-codigo"
                  placeholder="RES-2026-045"
                  value={uploadCodigo}
                  onChange={(e) => setUploadCodigo(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo documental</Label>
                <Select value={uploadTipo} onValueChange={setUploadTipo}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Sin especificar</SelectItem>
                    {TIPOS_DOCUMENTALES.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>
                        {tipo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Expediente (opcional)</Label>
              <Select
                value={uploadExpedienteId}
                onValueChange={setUploadExpedienteId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sin expediente asociado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Sin expediente asociado</SelectItem>
                  {expedientes.map((exp) => (
                    <SelectItem key={exp.id} value={exp.id}>
                      {exp.codigo} — {exp.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-desc">Descripción (opcional)</Label>
              <Input
                id="doc-desc"
                placeholder="Notas o resumen del documento"
                value={uploadDescripcion}
                onChange={(e) => setUploadDescripcion(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUploadOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={uploadMutation.isPending}>
                {uploadMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Subir documento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Nueva Versión */}
      <Dialog
        open={Boolean(versionTarget)}
        onOpenChange={(open) => {
          if (!open) setVersionTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva versión de {versionTarget?.titulo}</DialogTitle>
            <DialogDescription>
              Versión actual: v{versionTarget?.versionLabel}. El nuevo archivo
              se versionará en Alfresco.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVersionSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ver-file">Archivo actualizado</Label>
              <Input
                id="ver-file"
                type="file"
                onChange={(e) => setVersionFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ver-comment">Comentario de versión</Label>
              <Input
                id="ver-comment"
                placeholder="Ej. Versión firmada digitalmente"
                value={versionComment}
                onChange={(e) => setVersionComment(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={versionMajor}
                onChange={(e) => setVersionMajor(e.target.checked)}
                className="size-4 rounded border-input"
              />
              <span>Incrementar versión mayor (ej. 1.0 → 2.0)</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setVersionTarget(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={versionMutation.isPending}>
                {versionMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Subir versión
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Historial de Versiones */}
      <Dialog
        open={Boolean(historyTarget)}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Historial de versiones</DialogTitle>
            <DialogDescription>{historyTarget?.titulo}</DialogDescription>
          </DialogHeader>

          {versionsQuery.isLoading ? (
            <div className="space-y-2 py-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : versionsQuery.isError ? (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{getApiErrorMessage(versionsQuery.error)}</span>
            </div>
          ) : (versionsQuery.data?.items.length ?? 0) === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No se encontraron versiones registradas en Alfresco.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto py-2">
              {versionsQuery.data?.items.map((ver) => (
                <div
                  key={ver.id}
                  className="flex items-start justify-between rounded-lg border p-3 text-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        v{ver.id}
                      </Badge>
                      <span className="font-medium">{ver.name}</span>
                    </div>
                    {ver.versionComment && (
                      <p className="text-xs text-muted-foreground">
                        {ver.versionComment}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {ver.modifiedByUser?.displayName ?? "—"}
                      {ver.modifiedAt
                        ? ` · ${new Date(ver.modifiedAt).toLocaleString("es-BO")}`
                        : ""}
                    </p>
                  </div>
                  {ver.content?.sizeInBytes !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {formatBytes(ver.content.sizeInBytes)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryTarget(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
