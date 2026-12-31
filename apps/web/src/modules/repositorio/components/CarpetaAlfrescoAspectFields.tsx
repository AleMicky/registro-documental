import { List, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  FormField,
} from "@/components/common";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type CatCampoDocumentoItem,
  DynamicCampoControl,
  useCamposDocumentoMutations,
} from "@/modules/catalogos";
import { CampoValoresDrawer } from "@/modules/repositorio/components/CampoValoresDrawer";
import type { CarpetaAlfrescoMetadatosFormValues } from "../schemas/carpeta-metadatos.schema";

interface CarpetaAlfrescoAspectFieldsProps {
  form: UseFormReturn<CarpetaAlfrescoMetadatosFormValues>;
  camposCarpeta: CatCampoDocumentoItem[];
  disabled: boolean;
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
}

export function CarpetaAlfrescoAspectFields({
  form,
  camposCarpeta,
  disabled,
  onEditCampo,
}: CarpetaAlfrescoAspectFieldsProps) {
  const [deleteTarget, setDeleteTarget] =
    useState<CatCampoDocumentoItem | null>(null);
  const [valoresCampo, setValoresCampo] =
    useState<CatCampoDocumentoItem | null>(null);
  const { remove: removeCampo } = useCamposDocumentoMutations();

  const aplicarAspecto = useWatch({
    control: form.control,
    name: "aplicarAspectoExpediente",
  });

  const propsMap = useWatch({
    control: form.control,
    name: "propiedadesParametrizadas",
  });

  const handleParamChange = (propName: string, value: string) => {
    form.setValue("propiedadesParametrizadas", {
      ...propsMap,
      [propName]: value,
    });
  };

  return (
    <>
      <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="meta-aspect-expediente"
              className="cursor-pointer text-xs font-semibold"
            >
              Es un expediente o proyecto
            </Label>
            <p className="text-xs text-muted-foreground">
              Actívelo para registrar los datos del expediente.
            </p>
          </div>
          <Switch
            id="meta-aspect-expediente"
            checked={aplicarAspecto}
            onCheckedChange={(checked) =>
              form.setValue("aplicarAspectoExpediente", checked)
            }
            disabled={disabled}
          />
        </div>

        {aplicarAspecto && (
          <div className="mt-3 border-t border-border/60 pt-3">
            {camposCarpeta.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Aún no hay datos definidos. Créelos con «Nuevo campo».
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {camposCarpeta.map((campo) => (
                  <div key={campo.id} className="flex items-end gap-1.5">
                    <div className="min-w-0 flex-1">
                      <FormField
                        label={campo.etiqueta}
                        htmlFor={`meta-folder-prop-${campo.clave}`}
                      >
                        <DynamicCampoControl
                          id={`meta-folder-prop-${campo.clave}`}
                          campo={campo}
                          value={propsMap?.[campo.alfrescoPropiedad] ?? ""}
                          onChange={(val) =>
                            handleParamChange(campo.alfrescoPropiedad, val)
                          }
                          disabled={disabled}
                        />
                      </FormField>
                    </div>
                    {campo.tipoControl.startsWith("SELECCION") && (
                      <ActionIconButton
                        label={`Valores de ${campo.etiqueta}`}
                        icon={<List className="size-3.5" />}
                        disabled={disabled}
                        onClick={() => setValoresCampo(campo)}
                      />
                    )}
                    <ActionIconButton
                      label={`Editar campo ${campo.etiqueta}`}
                      icon={<Pencil className="size-3.5" />}
                      disabled={disabled}
                      onClick={() => onEditCampo(campo)}
                    />
                    {!campo.esSistema && (
                      <ActionIconButton
                        label={`Quitar campo ${campo.etiqueta}`}
                        icon={<Trash2 className="size-3.5" />}
                        destructive
                        disabled={disabled || removeCampo.isPending}
                        onClick={() => setDeleteTarget(campo)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {valoresCampo && (
        <CampoValoresDrawer
          campo={valoresCampo}
          siteId=""
          onClose={() => setValoresCampo(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="¿Eliminar campo dinámico de carpeta?"
        description={`Se quitará el campo "${deleteTarget?.etiqueta ?? ""}" de todas las carpetas.`}
        confirmLabel="Eliminar campo"
        variant="destructive"
        isLoading={removeCampo.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          removeCampo.mutate(deleteTarget.id, {
            onSuccess: () => {
              toast.success(
                "Campo eliminado",
                `Se quitó "${deleteTarget.etiqueta}".`,
              );
              setDeleteTarget(null);
            },
            onError: (err) => {
              toast.error("No se pudo eliminar", getApiErrorMessage(err));
              setDeleteTarget(null);
            },
          });
        }}
      />
    </>
  );
}
