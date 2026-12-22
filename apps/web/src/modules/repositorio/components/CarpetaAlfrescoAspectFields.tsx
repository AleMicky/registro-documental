import { Plus, Trash2 } from "lucide-react";
import {
  useFieldArray,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import type { CarpetaAlfrescoMetadatosFormValues } from "../schemas/carpeta-metadatos.schema";

interface CarpetaAlfrescoAspectFieldsProps {
  form: UseFormReturn<CarpetaAlfrescoMetadatosFormValues>;
  aspectoExpediente: string;
  camposCarpeta: CatCampoDocumentoItem[];
  disabled: boolean;
}

export function CarpetaAlfrescoAspectFields({
  form,
  aspectoExpediente,
  camposCarpeta,
  disabled,
}: CarpetaAlfrescoAspectFieldsProps) {
  const extraFields = useFieldArray({
    control: form.control,
    name: "propiedadesExtra",
  });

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
              Aspecto de carpeta ({aspectoExpediente})
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Los campos de esta sección se parametrizan desde Catálogos →
              Campos y Metadatos (ámbito Carpeta).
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
                No hay campos de ámbito Carpeta configurados en Catálogos.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {camposCarpeta.map((campo) => (
                  <FormField
                    key={campo.id}
                    label={`${campo.etiqueta} (${campo.alfrescoPropiedad})`}
                    htmlFor={`meta-folder-prop-${campo.clave}`}
                  >
                    <Input
                      id={`meta-folder-prop-${campo.clave}`}
                      type={campo.tipoControl === "FECHA" ? "date" : "text"}
                      className="h-8 text-xs"
                      value={propsMap?.[campo.alfrescoPropiedad] ?? ""}
                      onChange={(e) =>
                        handleParamChange(
                          campo.alfrescoPropiedad,
                          e.target.value,
                        )
                      }
                      disabled={disabled}
                    />
                  </FormField>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-foreground">
            Propiedades personalizadas adicionales
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() => extraFields.append({ key: "", value: "" })}
            disabled={disabled}
          >
            <Plus className="size-3" />
            Agregar propiedad
          </Button>
        </div>

        {extraFields.fields.map((field, index) => (
          <div
            key={field.id}
            className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]"
          >
            <FormField
              label=""
              error={
                form.formState.errors.propiedadesExtra?.[index]?.key?.message
              }
            >
              <Input
                className="h-8 font-mono text-xs"
                placeholder="prefijo:propiedad"
                disabled={disabled}
                {...form.register(`propiedadesExtra.${index}.key`)}
              />
            </FormField>
            <FormField
              label=""
              error={
                form.formState.errors.propiedadesExtra?.[index]?.value?.message
              }
            >
              <Input
                className="h-8 text-xs"
                placeholder="Valor"
                disabled={disabled}
                {...form.register(`propiedadesExtra.${index}.value`)}
              />
            </FormField>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-destructive hover:text-destructive"
              onClick={() => extraFields.remove(index)}
              disabled={disabled}
              aria-label="Quitar propiedad"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </>
  );
}
