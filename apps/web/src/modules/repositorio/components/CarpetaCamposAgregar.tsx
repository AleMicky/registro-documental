import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ActionIconButton, ConfirmDialog } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type CatCampoDocumentoItem,
  useCamposDocumentoMutations,
} from "@/modules/catalogos";

interface CarpetaCamposAgregarProps {
  campos: CatCampoDocumentoItem[];
  disabled: boolean;
  onAdd: (clave: string) => void;
  onCreate: () => void;
  onEdit: (campo: CatCampoDocumentoItem) => void;
}

export function CarpetaCamposAgregar({
  campos,
  disabled,
  onAdd,
  onCreate,
  onEdit,
}: CarpetaCamposAgregarProps) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<CatCampoDocumentoItem | null>(null);
  const { remove } = useCamposDocumentoMutations();
  // Solo los del sitio: los generales y del sistema no se ofrecen aquí.
  const propios = campos.filter((campo) => campo.siteId);

  const handleDelete = () => {
    if (!deleteTarget) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => toast.success("Campo eliminado", deleteTarget.etiqueta),
      onError: (err) =>
        toast.error("No se pudo eliminar", getApiErrorMessage(err)),
      onSettled: () => setDeleteTarget(null),
    });
  };

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 gap-1.5 text-xs"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Plus className="size-3.5" />
        Agregar campo
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Agregar campo</DialogTitle>
            <DialogDescription>
              Cree un campo nuevo o agregue uno ya creado en este sitio.
            </DialogDescription>
          </DialogHeader>

          <Button
            type="button"
            size="sm"
            className="h-8 w-full gap-1.5 text-xs"
            onClick={() => {
              setOpen(false);
              onCreate();
            }}
          >
            <Plus className="size-3.5" />
            Crear campo nuevo
          </Button>

          {propios.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">
              No hay campos de este sitio por agregar.
            </p>
          ) : (
            <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
              {propios.map((campo) => (
                <li key={campo.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="min-w-0 flex-1 text-xs font-medium">
                    {campo.etiqueta}
                  </span>
                  <ActionIconButton
                    label={`Editar ${campo.etiqueta}`}
                    icon={<Pencil className="size-3.5" />}
                    onClick={() => {
                      setOpen(false);
                      onEdit(campo);
                    }}
                  />
                  <ActionIconButton
                    label={`Eliminar ${campo.etiqueta}`}
                    icon={<Trash2 className="size-3.5" />}
                    destructive
                    disabled={remove.isPending}
                    onClick={() => setDeleteTarget(campo)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => onAdd(campo.clave)}
                  >
                    Agregar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar campo?"
        description={`"${deleteTarget?.etiqueta ?? ""}" se eliminará de todas las carpetas de este sitio. No se puede deshacer.`}
        confirmLabel="Eliminar campo"
        variant="destructive"
        isLoading={remove.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
