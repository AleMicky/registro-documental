import { useMemo, useState } from "react";
import { SearchInput } from "@/components/common";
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
  type DynamicCatalogOption,
  useEspecialidadesQuery,
  useEstadosDocumentalesQuery,
  useEtapasQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import { normalizeText } from "@/modules/repositorio/components/authority-autocomplete/AuthorityAutocomplete.shared";
import {
  CarpetaCamposMatrixRow,
  type CampoRowActions,
} from "@/modules/repositorio/components/CarpetaCamposMatrixRow";

interface CarpetaCamposMatrixTableProps extends CampoRowActions {
  siteId: string;
  campos: CatCampoDocumentoItem[];
  camposVisibles: string[];
  camposObligatorios: string[];
  valoresPorDefecto: Record<string, string>;
  disabled: boolean;
}

export function CarpetaCamposMatrixTable({
  campos,
  camposVisibles,
  camposObligatorios,
  valoresPorDefecto,
  disabled,
  siteId,
  ...actions
}: CarpetaCamposMatrixTableProps) {
  const [search, setSearch] = useState("");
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
  const term = normalizeText(search.trim());
  const filtered = campos.filter((c) =>
    normalizeText(`${c.etiqueta} ${c.alfrescoPropiedad}`).includes(term),
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar campo..."
        />
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {campos.filter((c) => visibleSet.has(c.clave)).length} de{" "}
          {campos.length} visibles ·{" "}
          {campos.filter((c) => requiredSet.has(c.clave)).length} obligatorios
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border/70">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-8 text-xs">Campo</TableHead>
              <TableHead className="h-8 w-20 text-center text-xs">
                Visible
              </TableHead>
              <TableHead className="h-8 w-24 text-center text-xs">
                Obligatorio
              </TableHead>
              <TableHead className="h-8 min-w-[320px] text-xs">
                Valor por defecto
              </TableHead>
              <TableHead className="h-8 w-20 text-right text-xs">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-6 text-center text-xs text-muted-foreground"
                >
                  No hay campos que coincidan.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((campo) => (
              <CarpetaCamposMatrixRow
                key={campo.id}
                siteId={siteId}
                valores={valoresPorDefecto}
                campo={campo}
                visible={visibleSet.has(campo.clave)}
                required={requiredSet.has(campo.clave)}
                value={valoresPorDefecto[campo.clave] ?? ""}
                disabled={disabled}
                catalogOptionsBySource={catalogOptionsBySource}
                {...actions}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
