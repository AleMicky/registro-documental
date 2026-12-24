import { FormField } from "@/components/common";
import {
  DynamicCampoControl,
  useCamposDocumentoQuery,
} from "@/modules/catalogos";

interface DocumentoCampoOpcionesProps {
  clave: string;
  value: string;
  onChange: (value: string) => void;
  valores: Record<string, string>;
  disabled: boolean;
  siteId?: string;
}

/** Campo de sistema del documento cuyas opciones vienen del motor de formularios. */
export function DocumentoCampoOpciones({
  clave,
  value,
  onChange,
  valores,
  disabled,
  siteId,
}: DocumentoCampoOpcionesProps) {
  const campo = useCamposDocumentoQuery(true, true, "DOCUMENTO").data?.find(
    (c) => c.clave === clave,
  );
  if (!campo) return null;

  return (
    <FormField label={campo.etiqueta} htmlFor={`doc-${clave}`}>
      <DynamicCampoControl
        id={`doc-${clave}`}
        campo={campo}
        value={value}
        onChange={onChange}
        disabled={disabled}
        siteId={siteId}
        valores={valores}
      />
    </FormField>
  );
}
