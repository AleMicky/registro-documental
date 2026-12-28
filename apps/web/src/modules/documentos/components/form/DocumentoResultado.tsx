import { CheckCircle2, Eye, FilePlus2, Pencil } from "lucide-react";
import { useEffect } from "react";
import { PageContainer, Stepper } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatBytes } from "@/lib/format";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useEstadosDocumento } from "../../hooks/useEstadosDocumento";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import type { Documento } from "../../types";
import { SyncPendienteAviso } from "../SyncPendienteAviso";

interface DocumentoResultadoProps {
  documento: Documento;
  catalogTipos: CatTipoDocumental[];
  onPreview: () => void;
  onEdit: () => void;
  /** Ausente al catalogar: no hay otro archivo que subir desde aquí. */
  onNew?: () => void;
  onBack: () => void;
}

/** Último paso: resumen de lo que quedó registrado y qué hacer después. */
export function DocumentoResultado({
  documento,
  catalogTipos,
  onPreview,
  onEdit,
  onNew,
  onBack,
}: DocumentoResultadoProps) {
  const { etiqueta } = useEstadosDocumento();
  const { opciones } = useNivelesDocumento();

  // El botón de guardar está abajo: el resumen se lee desde el principio.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const datos: [string, string | null | undefined][] = [
    ["Código", documento.codigo],
    ["Archivo", documento.nombreArchivo],
    ["Tamaño", formatBytes(documento.tamanoBytes)],
    ["Versión", documento.versionLabel],
    [
      "Tipo documental",
      catalogTipos.find((t) => t.codigo === documento.tipoDocumental)?.nombre ??
        documento.tipoDocumental,
    ],
    [
      "Confidencialidad",
      opciones.find((n) => n.value === documento.confidencialidad)?.label ??
        documento.confidencialidad,
    ],
    ["Estado", etiqueta(documento.estado)],
    ["Fecha del documento", documento.fechaDocumento?.slice(0, 10)],
    ["Elaboró", documento.elaboro],
    ["Palabras clave", documento.palabrasClave?.join(", ")],
    ["Ubicación", documento.alfrescoPath],
    ["Descripción", documento.descripcion],
  ];

  return (
    <PageContainer size="narrow" className="space-y-3 sm:space-y-3.5">
      <div className="flex justify-end">
        <Stepper
          steps={[
            { label: "Destino", status: "done" },
            { label: "Ficha", status: "done" },
            { label: "Resultado", status: "current" },
          ]}
        />
      </div>

      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex items-start gap-2.5 border-b border-border/70 bg-emerald-500/8 px-4 py-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight">
              Documento registrado
            </h1>
            <p className="text-xs break-words text-muted-foreground">
              {documento.titulo}
            </p>
          </div>
        </div>

        <CardContent className="space-y-3 p-4">
          {documento.alfrescoSyncPendiente && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/8 px-3.5 py-2.5 text-xs">
              <span className="min-w-0">
                Alfresco no recibió los metadatos de este documento.
              </span>
              <SyncPendienteAviso documentoId={documento.id} />
            </div>
          )}

          <dl className="grid gap-3 sm:grid-cols-2">
            {datos
              .filter(([, valor]) => valor)
              .map(([nombre, valor]) => (
                <div key={nombre} className="min-w-0">
                  <dt className="text-[11px] text-muted-foreground">{nombre}</dt>
                  <dd className="text-xs font-medium break-words">{valor}</dd>
                </div>
              ))}
          </dl>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-3">
            <Button variant="ghost" size="sm" className="h-8" onClick={onBack}>
              Volver a documentos
            </Button>
            <Button variant="outline" size="sm" className="h-8" onClick={onEdit}>
              <Pencil className="size-3.5" />
              Editar ficha
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={onPreview}
            >
              <Eye className="size-3.5" />
              Ver archivo
            </Button>
            {onNew && (
              <Button size="sm" className="h-8" onClick={onNew}>
                <FilePlus2 className="size-3.5" />
                Subir otro
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
