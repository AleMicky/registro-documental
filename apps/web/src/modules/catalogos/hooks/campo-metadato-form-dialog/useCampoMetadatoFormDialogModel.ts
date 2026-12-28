import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import { useCamposDocumentoMutations } from "@/modules/catalogos/hooks/useCamposDocumento";
import { useParametrosRepositorioQuery } from "@/modules/catalogos/hooks/useParametrosRepositorio";
import {
  type CreateCampoDocumentoFormValues,
  createCampoDocumentoSchema,
} from "@/modules/catalogos/schemas/campos-documento.schema";
import { claveDesdeEtiqueta } from "@/modules/catalogos/components/campo-metadato-form-dialog/campoDatosBase";
import { type CampoMetadatoFormDialogProps } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogProps";

export function useCampoMetadatoFormDialogModel({
  open,
  campo,
  defaultAmbito = "DOCUMENTO",
  siteId,
  onCreated,
  onClose,
}: CampoMetadatoFormDialogProps) {
  const { create, update } = useCamposDocumentoMutations();
  const mutation = campo ? update : create;
  const paramsQuery = useParametrosRepositorioQuery(true, open);
  const cmmPrefix =
    paramsQuery.data?.find((p) => p.clave === "ALFRESCO_CMM_PREFIX")?.valor ||
    "endedin";
  const form = useForm<CreateCampoDocumentoFormValues>({
    resolver: zodResolver(createCampoDocumentoSchema),
    defaultValues: {
      clave: campo?.clave ?? "",
      etiqueta: campo?.etiqueta ?? "",
      alfrescoPropiedad: campo?.alfrescoPropiedad ?? "",
      ambito: campo?.ambito ?? defaultAmbito,
      tipoControl:
        (campo?.tipoControl as CreateCampoDocumentoFormValues["tipoControl"]) ??
        "TEXTO",
      catalogoFuente: campo?.catalogoFuente ?? "",
      placeholder: campo?.placeholder ?? "",
      descripcion: campo?.descripcion ?? "",
      grupo:
        campo?.grupo ??
        (defaultAmbito === "CARPETA" ? "EXPEDIENTE" : "METADATOS"),
    },
  });
  const tipoControl = useWatch({ control: form.control, name: "tipoControl" });
  // Leerlo al renderizar suscribe el formulario a los campos editados a mano.
  const { dirtyFields } = form.formState;
  // Mientras no se editen a mano, clave y propiedad siguen a la etiqueta.
  const fillTechnical = (clave: string) => {
    const opts = { shouldValidate: form.formState.isSubmitted };
    if (!dirtyFields.clave) {
      form.setValue("clave", clave, opts);
    }
    if (!dirtyFields.alfrescoPropiedad) {
      const current = form.getValues("clave");
      form.setValue(
        "alfrescoPropiedad",
        current ? `${cmmPrefix}:${current}` : "",
        opts,
      );
    }
  };
  const handleEtiquetaChange = (etiqueta: string) => {
    if (!campo) fillTechnical(claveDesdeEtiqueta(etiqueta));
  };
  const onSubmit = (values: CreateCampoDocumentoFormValues) => {
    if (campo) {
      update.mutate(
        {
          id: campo.id,
          payload: {
            etiqueta: values.etiqueta,
            ...(!campo.esSistema && { tipoControl: values.tipoControl }),
            grupo: values.grupo,
            placeholder: values.placeholder || null,
            ...(values.tipoControl === "SELECT_CATALOGO" && {
              catalogoFuente: values.catalogoFuente,
            }),
          },
        },
        {
          onSuccess: () => {
            toast.success("Campo actualizado", values.etiqueta);
            onClose();
          },
        },
      );
      return;
    }
    create.mutate(
      {
        siteId,
        clave: values.clave,
        etiqueta: values.etiqueta,
        alfrescoPropiedad: values.alfrescoPropiedad,
        ambito: values.ambito,
        tipoControl: values.tipoControl,
        catalogoFuente:
          values.tipoControl === "SELECT_CATALOGO"
            ? values.catalogoFuente || null
            : null,
        placeholder: values.placeholder || null,
        descripcion: values.descripcion || null,
        grupo: values.grupo,
      },
      {
        onSuccess: (created) => {
          toast.success("Campo creado", created.etiqueta);
          form.reset();
          onCreated?.(created);
          onClose();
        },
      },
    );
  };

  return {
    mutation,
    cmmPrefix,
    form,
    tipoControl,
    handleEtiquetaChange,
    fillTechnical,
    onSubmit,
  };
}
