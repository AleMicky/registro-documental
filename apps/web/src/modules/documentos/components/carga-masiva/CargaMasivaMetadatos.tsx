import { SlidersHorizontal } from "lucide-react";
import { FormField } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { DynamicCampoControl } from "@/modules/catalogos";
import { useCatalogOptions } from "../../hooks/useCatalogOptions";
import type { useBulkMetadatos } from "../../hooks/carga-masiva/useBulkMetadatos";

interface CargaMasivaMetadatosProps {
  metadatos: ReturnType<typeof useBulkMetadatos>;
  tipoDocumental: string;
  disabled: boolean;
  onChange: (clave: string, value: string) => void;
}

export function CargaMasivaMetadatos({
  metadatos,
  tipoDocumental,
  disabled,
  onChange,
}: CargaMasivaMetadatosProps) {
  const { campos, valores, obligatorios, siteId } = metadatos;
  const catalogOptions = useCatalogOptions(
    campos.some((c) => c.tipoControl === "SELECT_CATALOGO"),
    siteId,
  );
  if (campos.length === 0) return null;

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardContent className="space-y-3 p-3.5">
        <div className="flex items-start gap-2">
          <SlidersHorizontal className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <div>
            <h2 className="text-xs font-semibold">Metadatos del lote</h2>
            <p className="text-[11px] text-muted-foreground">
              Se guardan en todos los documentos que subas en esta tanda.
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {campos.map((campo) => (
            <div key={campo.id} className="min-w-0">
              <FormField
                label={campo.etiqueta}
                htmlFor={`lote-${campo.clave}`}
                required={obligatorios.includes(campo.clave)}
              >
                <DynamicCampoControl
                  id={`lote-${campo.clave}`}
                  campo={campo}
                  value={valores[campo.clave] ?? ""}
                  onChange={(value) => onChange(campo.clave, value)}
                  disabled={disabled}
                  siteId={siteId}
                  catalogOptionsBySource={catalogOptions}
                  valores={{ ...valores, tipoDocumental }}
                />
              </FormField>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
