import { List, Pencil, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { CATALOGOS_DE_SITIO } from "@/modules/repositorio/components/CampoValoresDialog";

interface CarpetaCamposMatrixTableProps {
  siteId: string;
  campos: CatCampoDocumentoItem[];
  camposVisibles: string[];
  camposObligatorios: string[];
  valoresPorDefecto: Record<string, string>;
  disabled: boolean;
  onToggleVisible: (clave: string, checked: boolean) => void;
  onToggleRequired: (clave: string, checked: boolean) => void;
  onChangeDefault: (clave: string, value: string) => void;
  onDeleteCampo: (campo: CatCampoDocumentoItem) => void;
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
  onValoresCampo: (campo: CatCampoDocumentoItem) => void;
}

export function CarpetaCamposMatrixTable({
  campos,
  camposVisibles,
  camposObligatorios,
  valoresPorDefecto,
  disabled,
  onToggleVisible,
  onToggleRequired,
  onChangeDefault,
  onDeleteCampo,
  onEditCampo,
  onValoresCampo,
  siteId,
}: CarpetaCamposMatrixTableProps) {
  const tiposQuery = useTiposDocumentalesQuery(true, true, siteId);
  const especialidadesQuery = useEspecialidadesQuery(true, true, siteId);
  const etapasQuery = useEtapasQuery(true, true, siteId);
  const nivelesQuery = useNivelesConfidencialidadQuery(true);
  const estadosQuery = useEstadosDocumentalesQuery(true);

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

  const visibleSet = new Set(camposVisibles);
  const requiredSet = new Set(camposObligatorios);

  return (
    <div className="overflow-x-auto rounded-lg border border-border/70">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="h-8 text-xs">
              Campo de documento / Propiedad Alfresco
            </TableHead>
            <TableHead className="h-8 w-20 text-center text-xs">
              Visible
            </TableHead>
            <TableHead className="h-8 w-24 text-center text-xs">
              Obligatorio
            </TableHead>
            <TableHead className="h-8 min-w-[200px] text-xs">
              Valor por defecto
            </TableHead>
            <TableHead className="h-8 w-40 text-right text-xs">
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {campos.map((campo) => {
            const isVisible = visibleSet.has(campo.clave);
            const isRequired = requiredSet.has(campo.clave);
            return (
              <TableRow key={campo.id}>
                <TableCell className="py-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-foreground">
                      {campo.etiqueta}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge
                        variant="outline"
                        className="h-4.5 px-1.5 font-mono text-[10px] font-normal text-muted-foreground"
                      >
                        {campo.alfrescoPropiedad}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {campo.tipoControl}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-2 text-center">
                  <Checkbox
                    checked={isVisible}
                    onCheckedChange={(v) =>
                      onToggleVisible(campo.clave, v === true)
                    }
                    disabled={disabled}
                    aria-label={`Visible ${campo.etiqueta}`}
                  />
                </TableCell>
                <TableCell className="py-2 text-center">
                  <Checkbox
                    checked={isRequired}
                    onCheckedChange={(v) =>
                      onToggleRequired(campo.clave, v === true)
                    }
                    disabled={disabled}
                    aria-label={`Obligatorio ${campo.etiqueta}`}
                  />
                </TableCell>
                <TableCell className="py-2">
                  <DynamicCampoControl
                    campo={campo}
                    value={valoresPorDefecto[campo.clave] ?? ""}
                    onChange={(val) => onChangeDefault(campo.clave, val)}
                    disabled={disabled}
                    compact
                    catalogOptionsBySource={catalogOptionsBySource}
                  />
                </TableCell>
                <TableCell className="py-2 text-right">
                  <div className="flex justify-end gap-1">
                    {(campo.tipoControl.startsWith("SELECCION") ||
                      (campo.catalogoFuente ?? "") in CATALOGOS_DE_SITIO) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="h-7 gap-1 text-[11px]"
                        aria-label={`Valores de ${campo.etiqueta}`}
                        disabled={disabled}
                        onClick={() => onValoresCampo(campo)}
                      >
                        <List className="size-3.5" />
                        Valores
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      className="size-7"
                      title={`Editar campo ${campo.etiqueta}`}
                      aria-label={`Editar campo ${campo.etiqueta}`}
                      disabled={disabled}
                      onClick={() => onEditCampo(campo)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      className="size-7 border-destructive/30 text-destructive hover:border-destructive/60 hover:bg-destructive/10 hover:text-destructive"
                      title={`Quitar campo ${campo.etiqueta}`}
                      aria-label={`Quitar campo ${campo.etiqueta}`}
                      disabled={disabled}
                      onClick={() => onDeleteCampo(campo)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
