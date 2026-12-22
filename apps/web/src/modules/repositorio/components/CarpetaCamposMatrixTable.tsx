import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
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
import {
  type CatCampoDocumentoItem,
  useEspecialidadesQuery,
  useEstadosDocumentalesQuery,
  useEtapasQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";

const NONE_OPTION = "__none__";

interface CatalogOption {
  value: string;
  label: string;
}

interface CarpetaCamposMatrixTableProps {
  campos: CatCampoDocumentoItem[];
  camposVisibles: string[];
  camposObligatorios: string[];
  valoresPorDefecto: Record<string, string>;
  disabled: boolean;
  onToggleVisible: (clave: string, checked: boolean) => void;
  onToggleRequired: (clave: string, checked: boolean) => void;
  onChangeDefault: (clave: string, value: string) => void;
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
}: CarpetaCamposMatrixTableProps) {
  const tiposQuery = useTiposDocumentalesQuery(true);
  const especialidadesQuery = useEspecialidadesQuery(true);
  const etapasQuery = useEtapasQuery(true);
  const nivelesQuery = useNivelesConfidencialidadQuery(true);
  const estadosQuery = useEstadosDocumentalesQuery(true);

  const catalogOptionsBySource = useMemo<Record<string, CatalogOption[]>>(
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

  const renderDefaultControl = (campo: CatCampoDocumentoItem) => {
    const val = valoresPorDefecto[campo.clave] ?? "";
    const options = campo.catalogoFuente
      ? catalogOptionsBySource[campo.catalogoFuente]
      : undefined;

    if (campo.tipoControl === "SELECT_CATALOGO" && options) {
      return (
        <Select
          value={val || NONE_OPTION}
          onValueChange={(next) =>
            onChangeDefault(campo.clave, next === NONE_OPTION ? "" : next)
          }
          disabled={disabled}
        >
          <SelectTrigger className="h-7.5 text-xs">
            <SelectValue placeholder="Sin definir" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE_OPTION}>Sin definir</SelectItem>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    return (
      <Input
        type={campo.tipoControl === "FECHA" ? "date" : "text"}
        className="h-7.5 text-xs"
        placeholder={
          campo.tipoControl === "LISTA"
            ? "Valores separados por coma"
            : "Valor por defecto (opcional)"
        }
        value={val}
        onChange={(e) => onChangeDefault(campo.clave, e.target.value)}
        disabled={disabled}
      />
    );
  };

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
                    <Badge
                      variant="outline"
                      className="h-4.5 px-1.5 font-mono text-[10px] font-normal text-muted-foreground"
                    >
                      {campo.alfrescoPropiedad}
                    </Badge>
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
                  {renderDefaultControl(campo)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
