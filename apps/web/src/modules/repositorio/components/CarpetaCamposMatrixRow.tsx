import { List, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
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
  onDeleteCampo: (campo: CatCampoDocumentoItem) => void;
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
  onValoresCampo: (campo: CatCampoDocumentoItem) => void;
}

interface CarpetaCamposMatrixRowProps extends CampoRowActions {
  siteId: string;
  valores: Record<string, string>;
  campo: CatCampoDocumentoItem;
  visible: boolean;
  required: boolean;
  value: string;
  disabled: boolean;
  catalogOptionsBySource: Record<string, DynamicCatalogOption[]>;
}

export function CarpetaCamposMatrixRow({
  siteId,
  valores,
  campo,
  visible,
  required,
  value,
  disabled,
  catalogOptionsBySource,
  onToggleVisible,
  onToggleRequired,
  onChangeDefault,
  onDeleteCampo,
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

  return (
    <TableRow>
      <TableCell className="py-2.5 whitespace-normal">
        <div className={cn("min-w-0 space-y-0.5", !visible && "opacity-55")}>
          <div className="text-xs font-medium text-foreground">
            {campo.etiqueta}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {tipo} ·{" "}
            <span className="font-mono text-[10px] break-all">
              {campo.alfrescoPropiedad}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className="py-2.5 text-center">
        <Checkbox
          checked={visible}
          onCheckedChange={(v) => onToggleVisible(campo.clave, v === true)}
          disabled={disabled}
          aria-label={`Visible ${campo.etiqueta}`}
        />
      </TableCell>
      <TableCell className="py-2.5 text-center">
        <Checkbox
          checked={required}
          onCheckedChange={(v) => onToggleRequired(campo.clave, v === true)}
          disabled={disabled}
          aria-label={`Obligatorio ${campo.etiqueta}`}
        />
      </TableCell>
      <TableCell className="py-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <DynamicCampoControl
              campo={campo}
              value={value}
              onChange={(val) => onChangeDefault(campo.clave, val)}
              disabled={disabled || !visible}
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
                <span className="rounded-full bg-background px-1.5 text-[10px] tabular-nums">
                  {total}
                </span>
              )}
            </Button>
          )}
        </div>
      </TableCell>
      <TableCell className="py-2.5 text-right">
        <div className="flex justify-end gap-1">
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
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
            title="Quitar campo"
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
}
