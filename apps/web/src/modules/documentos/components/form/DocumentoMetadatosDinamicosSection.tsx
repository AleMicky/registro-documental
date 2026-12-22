import { SlidersHorizontal } from "lucide-react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../../schemas";

interface DocumentoMetadatosDinamicosSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  camposDinamicos: CatCampoDocumentoItem[];
  camposVisibles?: string[];
  camposObligatorios?: string[];
  isSubmitting: boolean;
}

export function DocumentoMetadatosDinamicosSection({
  form,
  camposDinamicos,
  camposVisibles,
  camposObligatorios = [],
  isSubmitting,
}: DocumentoMetadatosDinamicosSectionProps) {
  const metadatosExtra =
    useWatch({ control: form.control, name: "metadatosExtra" }) ?? {};

  const visibleSet =
    camposVisibles && camposVisibles.length > 0 ? new Set(camposVisibles) : null;
  const requiredSet = new Set(camposObligatorios);

  const visibleCampos = camposDinamicos.filter((campo) =>
    visibleSet ? visibleSet.has(campo.clave) : campo.visiblePorDefecto,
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
          const val = metadatosExtra[campo.clave] ?? "";
          const fieldId = `doc-extra-${campo.clave}`;

          return (
            <FormField
              key={campo.id}
              label={campo.etiqueta}
              htmlFor={fieldId}
              required={isRequired}
              hint={campo.alfrescoPropiedad}
            >
              {campo.tipoControl === "TEXTAREA" ? (
                <textarea
                  id={fieldId}
                  rows={2}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-xs shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  value={val}
                  onChange={(e) =>
                    handleFieldChange(campo.clave, e.target.value)
                  }
                  disabled={isSubmitting}
                />
              ) : (
                <Input
                  id={fieldId}
                  type={campo.tipoControl === "FECHA" ? "date" : "text"}
                  className="h-8 text-xs"
                  placeholder={
                    campo.tipoControl === "LISTA"
                      ? "Valores separados por coma"
                      : undefined
                  }
                  value={val}
                  onChange={(e) =>
                    handleFieldChange(campo.clave, e.target.value)
                  }
                  disabled={isSubmitting}
                />
              )}
            </FormField>
          );
        })}
      </CardContent>
    </Card>
  );
}
