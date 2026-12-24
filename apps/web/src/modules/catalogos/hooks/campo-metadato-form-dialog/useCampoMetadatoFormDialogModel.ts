import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import { useCamposDocumentoMutations } from "@/modules/catalogos/hooks/useCamposDocumento";
import { useParametrosRepositorioQuery } from "@/modules/catalogos/hooks/useParametrosRepositorio";
import {
  type CreateCampoDocumentoFormValues,
  createCampoDocumentoSchema,
} from "@/modules/catalogos/schemas/campos-documento.schema";
import { type CampoMetadatoFormDialogProps } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogProps";

export function useCampoMetadatoFormDialogModel({
  open,
  campo,
  defaultAmbito = "DOCUMENTO",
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
    },
  });
  const tipoControl = useWatch({ control: form.control, name: "tipoControl" });
  const handleClaveBlur = () => {
    const clave = form.getValues("clave").trim();
    const prop = form.getValues("alfrescoPropiedad").trim();
    if (clave && !prop) {
      form.setValue("alfrescoPropiedad", `${cmmPrefix}:${clave}`, {
        shouldValidate: true,
      });
    }
  };
  const onSubmit = (values: CreateCampoDocumentoFormValues) => {
    if (campo) {
      update.mutate(
        {
          id: campo.id,
          payload: {
            etiqueta: values.etiqueta,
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
      },
      {
        onSuccess: (created) => {
          if (created.alfrescoSync?.synced) {
            toast.success(
              "Campo creado y sincronizado con Alfresco",
              created.alfrescoSync.message,
            );
          } else {
            toast.success(
              "Campo de metadatos creado",
              created.alfrescoSync?.message ??
                `${values.etiqueta} (${values.alfrescoPropiedad})`,
            );
          }
          form.reset({
            clave: "",
            etiqueta: "",
            alfrescoPropiedad: "",
            ambito: defaultAmbito,
            tipoControl: "TEXTO",
            catalogoFuente: "",
            placeholder: "",
            descripcion: "",
          });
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
    handleClaveBlur,
    onSubmit,
  };
}
