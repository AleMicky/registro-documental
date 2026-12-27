import { SlidersHorizontal } from "lucide-react";
import { Fragment } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  agruparPorSeccion,
  type CatCampoDocumentoItem,
  DynamicCampoControl,
} from "@/modules/catalogos";
import { useCampoFicha } from "../../hooks/useCampoFicha";
import { useCatalogOptions } from "../../hooks/useCatalogOptions";
import { useValoresCondiciones } from "../../hooks/useValoresCondiciones";
import type { DocumentoFichaFormValues } from "../../schemas";
import { camposDelMotor } from "../../utils/campos-motor";

interface DocumentoMetadatosSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  campos: CatCampoDocumentoItem[];
  camposVisibles?: string[];
  camposObligatorios?: string[];
  isSubmitting: boolean;
  siteId?: string;
}

/** Metadatos del documento, generados por completo desde el motor de formularios. */
export function DocumentoMetadatosSection({
  form,
  campos,
  camposVisibles,
  camposObligatorios = [],
  isSubmitting,
  siteId,
}: DocumentoMetadatosSectionProps) {
  const visibles = camposDelMotor(campos, camposVisibles);
  const { leer, escribir, values } = useCampoFicha(form);
  const condiciones = useValoresCondiciones(form);
  const catalogOptions = useCatalogOptions(
    visibles.some((c) => c.tipoControl === "SELECT_CATALOGO"),
    siteId,
  );

  if (visibles.length === 0) return null;

  return (
    <Card className="gap-0 border-border/80 py-0">
      <div className="flex items-center gap-2 border-b border-border/70 px-4 py-3">
        <SlidersHorizontal className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">Metadatos del documento</h2>
      </div>
      <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
        {agruparPorSeccion(visibles).map((grupo) => (
          <Fragment key={grupo.value}>
            {grupo.titulo && (
              <h3 className="col-span-full min-w-0 border-b border-border/70 pb-1 text-xs font-semibold break-words text-muted-foreground">
                {grupo.titulo}
              </h3>
            )}
            {grupo.items.map((campo) => (
              <div key={campo.id} className="min-w-0 space-y-1.5">
                <FormField
                  label={campo.etiqueta}
                  htmlFor={`doc-${campo.clave}`}
                  required={
                    camposObligatorios.includes(campo.clave) ||
                    campo.obligatorioPorDefecto
                  }
                  hint={campo.descripcion ?? undefined}
                >
                  <DynamicCampoControl
                    id={`doc-${campo.clave}`}
                    campo={campo}
                    value={leer(campo)}
                    onChange={(value) => escribir(campo, value)}
                    disabled={
                      isSubmitting ||
                      (campo.clave === "fechaDocumento" &&
                        Boolean(values.fechaNoIdentificada))
                    }
                    catalogOptionsBySource={catalogOptions}
                    siteId={siteId}
                    valores={condiciones}
                  />
                </FormField>
                {campo.clave === "fechaDocumento" && (
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                    <Controller
                      control={form.control}
                      name="fechaNoIdentificada"
                      render={({ field }) => (
                        <Switch
                          checked={Boolean(field.value)}
                          onCheckedChange={field.onChange}
                          disabled={isSubmitting}
                        />
                      )}
                    />
                    Fecha no identificada
                  </label>
                )}
              </div>
            ))}
          </Fragment>
        ))}
      </CardContent>
    </Card>
  );
}
