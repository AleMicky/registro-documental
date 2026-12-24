import { SlidersHorizontal } from "lucide-react";
import { useMemo } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type CatCampoDocumentoItem,
  DynamicCampoControl,
  type DynamicCatalogOption,
  useEspecialidadesQuery,
  useEstadosDocumentalesQuery,
  useEtapasQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../../schemas";

interface DocumentoMetadatosDinamicosSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  camposDinamicos: CatCampoDocumentoItem[];
  camposVisibles?: string[];
  camposObligatorios?: string[];
  isSubmitting: boolean;
  siteId?: string;
}

export function DocumentoMetadatosDinamicosSection({
  form,
  camposDinamicos,
  camposVisibles,
  camposObligatorios = [],
  isSubmitting,
  siteId,
}: DocumentoMetadatosDinamicosSectionProps) {
  const metadatosExtra =
    useWatch({ control: form.control, name: "metadatosExtra" }) ?? {};

  const tipoDocumental =
    useWatch({ control: form.control, name: "tipoDocumental" }) ?? "";

  const visibleSet =
    camposVisibles && camposVisibles.length > 0
      ? new Set(camposVisibles)
      : null;
  const requiredSet = new Set(camposObligatorios);

  const visibleCampos = camposDinamicos.filter((campo) =>
    visibleSet ? visibleSet.has(campo.clave) : campo.visiblePorDefecto,
  );

  const needsCatalog = visibleCampos.some(
    (c) => c.tipoControl === "SELECT_CATALOGO",
  );
  const tiposQuery = useTiposDocumentalesQuery(true, needsCatalog, siteId);
  const especialidadesQuery = useEspecialidadesQuery(
    true,
    needsCatalog,
    siteId,
  );
  const etapasQuery = useEtapasQuery(true, needsCatalog, siteId);
  const nivelesQuery = useNivelesConfidencialidadQuery(true, needsCatalog);
  const estadosQuery = useEstadosDocumentalesQuery(true, needsCatalog);

  const catalogOptionsBySource = useMemo<
    Record<string, DynamicCatalogOption[]>
  >(
    () => ({
      "tipos-documentales": (tiposQuery.data ?? []).map((t) => ({
        value: t.codigo,
        label: `${t.codigo} — ${t.nombre}`,
      })),
      especialidades: (especialidadesQuery.data ?? []).map((e) => ({
        value: e.codigo,
        label: `${e.codigo} — ${e.nombre}`,
      })),
      etapas: (etapasQuery.data ?? []).map((et) => ({
        value: et.codigo,
        label: `${et.codigo} — ${et.nombre}`,
      })),
      "niveles-confidencialidad": (nivelesQuery.data ?? []).map((n) => ({
        value: n.codigo,
        label: n.nombre,
      })),
      "estados-documentales": (estadosQuery.data ?? []).map((est) => ({
        value: est.codigo,
        label: est.nombre,
      })),
    }),
    [
      tiposQuery.data,
      especialidadesQuery.data,
      etapasQuery.data,
      nivelesQuery.data,
      estadosQuery.data,
    ],
  );

  if (visibleCampos.length === 0) return null;

  const handleFieldChange = (clave: string, value: string) => {
    form.setValue(
      "metadatosExtra",
      {
        ...metadatosExtra,
        [clave]: value,
      },
      { shouldDirty: true },
    );
  };

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">
            Metadatos Adicionales (Parametrizables)
          </CardTitle>
        </div>
        <Badge variant="outline" className="h-5 text-[10px]">
          Sincronizado con Alfresco
        </Badge>
      </CardHeader>

      <CardContent className="grid gap-3 sm:grid-cols-2">
        {visibleCampos.map((campo) => {
          const isRequired =
            requiredSet.has(campo.clave) || campo.obligatorioPorDefecto;
          const fieldId = `doc-extra-${campo.clave}`;

          return (
            <FormField
              key={campo.id}
              label={campo.etiqueta}
              htmlFor={fieldId}
              required={isRequired}
              hint={campo.descripcion || campo.alfrescoPropiedad}
            >
              <DynamicCampoControl
                id={fieldId}
                campo={campo}
                value={metadatosExtra[campo.clave] ?? ""}
                onChange={(val) => handleFieldChange(campo.clave, val)}
                disabled={isSubmitting}
                catalogOptionsBySource={catalogOptionsBySource}
                siteId={siteId}
                valores={{ ...metadatosExtra, tipoDocumental }}
              />
            </FormField>
          );
        })}
      </CardContent>
    </Card>
  );
}
