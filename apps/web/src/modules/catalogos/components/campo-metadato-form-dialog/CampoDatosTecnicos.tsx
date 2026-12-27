import type { UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/common";
import { Input } from "@/components/ui/input";
import type { CreateCampoDocumentoFormValues } from "@/modules/catalogos/schemas/campos-documento.schema";

interface CampoDatosTecnicosProps {
  form: UseFormReturn<CreateCampoDocumentoFormValues>;
  cmmPrefix: string;
  isEdit: boolean;
  disabled: boolean;
  onClaveChange: (clave: string) => void;
}

/** Datos que se generan solos; solo aparecen si hay un error que corregir. */
export function CampoDatosTecnicos({
  form,
  cmmPrefix,
  isEdit,
  disabled,
  onClaveChange,
}: CampoDatosTecnicosProps) {
  const { errors } = form.formState;
  const hasError = Boolean(errors.clave || errors.alfrescoPropiedad);

  if (!hasError) return null;

  return (
    <div
      className="rounded-lg border border-border/70 px-3 py-2"
    >
      <p className="text-xs font-medium text-destructive">
        Revise estos datos internos para poder crear el campo.
      </p>
      <div className="mt-3 grid gap-3 pb-1 sm:grid-cols-2">
        <FormField
          label="Clave técnica"
          htmlFor="dlg-campo-clave"
          required
          error={errors.clave?.message}
        >
          <Input
            id="dlg-campo-clave"
            className="h-8.5 font-mono text-xs"
            readOnly={isEdit}
            disabled={disabled}
            {...form.register("clave", {
              onChange: (e) => onClaveChange(e.target.value),
            })}
          />
        </FormField>

        <FormField
          label="Nombre interno"
          htmlFor="dlg-campo-alfresco"
          required
          error={errors.alfrescoPropiedad?.message}
        >
          <Input
            id="dlg-campo-alfresco"
            className="h-8.5 font-mono text-xs"
            readOnly={isEdit}
            placeholder={`${cmmPrefix}:nombreCampo`}
            disabled={disabled}
            {...form.register("alfrescoPropiedad")}
          />
        </FormField>

      </div>
    </div>
  );
}
