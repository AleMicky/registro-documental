import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CatMetadatoCampo, CatTipoDocumental } from "@/modules/catalogos";
import { DynamicMetadatosFields } from "../DynamicMetadatosFields";

interface DocumentoMetadatosSectionProps {
  campos: CatMetadatoCampo[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled: boolean;
  isLoading: boolean;
  isFetching: boolean;
  selectedCatalogTipo: CatTipoDocumental | null;
  activeTipoCodigo?: string;
  onChange: (clave: string, value: unknown) => void;
}

export function DocumentoMetadatosSection({
  campos,
  values,
  errors,
  disabled,
  isLoading,
  isFetching,
  selectedCatalogTipo,
  activeTipoCodigo,
  onChange,
}: DocumentoMetadatosSectionProps) {
  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-semibold text-primary">
            3
          </span>
          <CardTitle className="text-xs font-semibold tracking-tight">
            Metadatos dinámicos
          </CardTitle>
        </div>
        {selectedCatalogTipo && (
          <Badge variant="outline" className="h-5 px-2 text-[10px] font-normal">
            {selectedCatalogTipo.nombre}
          </Badge>
        )}
      </CardHeader>

      <CardContent className="p-3.5">
        <DynamicMetadatosFields
          campos={campos}
          values={values}
          errors={errors}
          disabled={disabled}
          isLoading={isLoading}
          isFetching={isFetching}
          selectedTipoLabel={
            selectedCatalogTipo?.nombre ?? activeTipoCodigo ?? null
          }
          onChange={onChange}
        />
      </CardContent>
    </Card>
  );
}
