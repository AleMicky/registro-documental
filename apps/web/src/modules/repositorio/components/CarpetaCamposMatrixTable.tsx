import { ListPlus, Plus } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { SearchInput } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CAMPO_CODIGO,
  CAMPO_FECHA,
  type CatCampoDocumentoItem,
  type DynamicCatalogOption,
  useEstadosDocumentalesQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import {
  CAMPO_GRUPOS,
  etiquetaSeccion,
  SIN_SECCION,
} from "@/modules/catalogos/components/campo-metadato-form-dialog/campoDatosBase";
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
  onCrearCampo: () => void;
  onCrearVarios: () => void;
}

export function CarpetaCamposMatrixTable({
  campos,
  camposVisibles,
  camposObligatorios,
  valoresPorDefecto,
  disabled,
  siteId,
  onCrearCampo,
  onCrearVarios,
  ...actions
}: CarpetaCamposMatrixTableProps) {
  const [search, setSearch] = useState("");
  const tiposQuery = useTiposDocumentalesQuery(true, true, siteId);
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
      "niveles-confidencialidad": (nivelesQuery.data ?? []).map((n) => ({
        value: n.codigo,
        label: n.nombre,
      })),
      "estados-documentales": (estadosQuery.data ?? []).map((est) => ({
        value: est.codigo,
        label: est.nombre,
      })),
    }),
    [tiposQuery.data, nivelesQuery.data, estadosQuery.data],
  );

  const visibleSet = new Set(camposVisibles);
  const requiredSet = new Set(camposObligatorios);
  const term = normalizeText(search.trim());
  // Los campos base van siempre, arriba y sin sección.
  const base = [CAMPO_CODIGO, CAMPO_FECHA].flatMap((clave) =>
    campos
      .filter((c) => c.clave === clave)
      .map((c) => ({ ...c, grupo: SIN_SECCION })),
  );
  const selected = [
    ...base,
    ...campos.filter(
      (c) => visibleSet.has(c.clave) && !base.some((b) => b.id === c.id),
    ),
  ];
  const filtered = selected.filter((c) =>
    normalizeText(`${c.etiqueta} ${c.alfrescoPropiedad}`).includes(term),
  );

  // Los grupos conocidos van en orden fijo; cualquier otro, al final.
  const known: string[] = CAMPO_GRUPOS.map((g) => g.value);
  const extra = [...new Set(filtered.map((c) => c.grupo))].filter(
    (g) => !known.includes(g),
  );
  // Los campos sin sección van primero y sin encabezado.
  const groups = [...new Set([SIN_SECCION, ...known, ...extra])]
    .map((value) => ({
      value,
      meta: CAMPO_GRUPOS.find((g) => g.value === value),
      items: filtered.filter((c) => c.grupo === value),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground tabular-nums">
          {selected.length} campo(s) ·{" "}
          {
            selected.filter(
              (c) =>
                c.clave === CAMPO_CODIGO ||
                c.obligatorioPorDefecto ||
                requiredSet.has(c.clave),
            ).length
          }{" "}
          obligatorios
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {selected.length > 6 && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar campo..."
            />
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            disabled={disabled}
            onClick={onCrearCampo}
          >
            <Plus className="size-3.5" />
            Agregar campo
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            disabled={disabled}
            onClick={onCrearVarios}
          >
            <ListPlus className="size-3.5" />
            Agregar varios
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border/70">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="h-8 text-xs">Campo</TableHead>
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
                  colSpan={4}
                  className="py-6 text-center text-xs text-muted-foreground"
                >
                  {selected.length === 0
                    ? "Aún no se pide ningún campo. Use «Agregar campo»."
                    : "No hay campos que coincidan."}
                </TableCell>
              </TableRow>
            )}
            {groups.map((group) => (
              <Fragment key={group.value}>
                {group.value !== SIN_SECCION && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={4} className="py-1.5 whitespace-normal">
                      <span className="text-xs font-semibold text-foreground">
                        {etiquetaSeccion(group.value)}
                      </span>
                      <span className="ml-2 text-[11px] text-muted-foreground">
                        {group.meta?.help}
                      </span>
                    </TableCell>
                  </TableRow>
                )}
                {group.items.map((campo) => (
                  <CarpetaCamposMatrixRow
                    key={campo.id}
                    siteId={siteId}
                    valores={valoresPorDefecto}
                    campo={campo}
                    required={
                      campo.obligatorioPorDefecto ||
                      requiredSet.has(campo.clave)
                    }
                    value={valoresPorDefecto[campo.clave] ?? ""}
                    disabled={disabled}
                    catalogOptionsBySource={catalogOptionsBySource}
                    {...actions}
                  />
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
