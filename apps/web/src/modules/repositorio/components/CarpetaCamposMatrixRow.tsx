import { List, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  CAMPO_CODIGO,
  CAMPO_FECHA,
  type CatCampoDocumentoItem,
  DynamicCampoControl,
  type DynamicCatalogOption,
  TIPOS_CONTROL_OPTIONS,
  useCampoOpcionesQuery,
} from "@/modules/catalogos";
import { tieneValores } from "@/modules/repositorio/components/campo-valores.shared";

export interface CampoRowActions {
  onToggleVisible: (clave: string, checked: boolean) => void;
  onToggleRequired: (clave: string, checked: boolean) => void;
  onChangeDefault: (clave: string, value: string) => void;
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
  onValoresCampo: (campo: CatCampoDocumentoItem) => void;
}

interface CarpetaCamposMatrixRowProps extends CampoRowActions {
  siteId: string;
  valores: Record<string, string>;
  campo: CatCampoDocumentoItem;
  required: boolean;
  value: string;
  disabled: boolean;
  catalogOptionsBySource: Record<string, DynamicCatalogOption[]>;
}

export function CarpetaCamposMatrixRow({
  siteId,
  valores,
  campo,
  required,
  value,
  disabled,
  catalogOptionsBySource,
  onToggleVisible,
  onToggleRequired,
  onChangeDefault,
  onEditCampo,
  onValoresCampo,
}: CarpetaCamposMatrixRowProps) {
  const tipo =
    TIPOS_CONTROL_OPTIONS.find((t) => t.value === campo.tipoControl)?.label ??
    campo.tipoControl;
  const opciones = useCampoOpcionesQuery(siteId).data?.opciones;
  const total = campo.tipoControl.startsWith("SELECCION")
    ? opciones?.filter((o) => o.campoId === campo.id).length
    : catalogOptionsBySource[campo.catalogoFuente ?? ""]?.length;
  const automatico = campo.clave === CAMPO_CODIGO;
  const esBase = automatico || campo.clave === CAMPO_FECHA;

  return (
    <TableRow>
      <TableCell className="py-2.5 whitespace-normal">
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-medium text-foreground">
            {campo.etiqueta}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {tipo}
            {esBase
              ? " · Campo base"
              : !campo.siteId && " · General (todos los sitios)"}
          </div>
        </div>
      </TableCell>
      <TableCell className="py-2.5 text-center">
        <Checkbox
          checked={automatico || required}
          onCheckedChange={(v) => onToggleRequired(campo.clave, v === true)}
          disabled={disabled || automatico || campo.obligatorioPorDefecto}
          aria-label={`Obligatorio ${campo.etiqueta}`}
        />
      </TableCell>
      <TableCell className="py-2.5">
        {automatico ? (
          <p className="text-xs whitespace-normal text-muted-foreground">
            Correlativo generado al registrar el documento; no se llena.
          </p>
        ) : (
          <div className="flex min-w-0 items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <DynamicCampoControl
                campo={campo}
                value={value}
                onChange={(val) => onChangeDefault(campo.clave, val)}
                disabled={disabled}
                compact
                catalogOptionsBySource={catalogOptionsBySource}
                siteId={siteId}
                valores={valores}
              />
            </div>
            {tieneValores(campo) && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 shrink-0 gap-1.5 px-2.5 text-[11px]"
                aria-label={`Administrar valores de ${campo.etiqueta}`}
                disabled={disabled}
                onClick={() => onValoresCampo(campo)}
              >
                <List className="size-3.5" />
                Valores
                {total !== undefined && (
                  <span className="rounded-full bg-background px-1.5 text-[11px] tabular-nums">
                    {total}
                  </span>
                )}
              </Button>
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="py-2.5 text-right">
        <div className="flex justify-end gap-1">
          {!esBase && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7"
              title="Editar campo"
              aria-label={`Editar campo ${campo.etiqueta}`}
              disabled={disabled}
              onClick={() => onEditCampo(campo)}
            >
              <Pencil className="size-3.5" />
            </Button>
          )}
          {!esBase && !campo.obligatorioPorDefecto && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7"
              title="Dejar de pedir este campo"
              aria-label={`Dejar de pedir ${campo.etiqueta}`}
              disabled={disabled}
              onClick={() => onToggleVisible(campo.clave, false)}
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
