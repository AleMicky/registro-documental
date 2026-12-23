import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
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
  defaultAmbito = "DOCUMENTO",
  onClose,
}: CampoMetadatoFormDialogProps) {
  const [optionDraft, setOptionDraft] = useState("");
  const { create } = useCamposDocumentoMutations();
  const paramsQuery = useParametrosRepositorioQuery(true, open);
  const cmmPrefix =
    paramsQuery.data?.find((p) => p.clave === "ALFRESCO_CMM_PREFIX")?.valor ||
    "endedin";
  const form = useForm<CreateCampoDocumentoFormValues>({
    resolver: zodResolver(createCampoDocumentoSchema),
    defaultValues: {
      clave: "",
      etiqueta: "",
      alfrescoPropiedad: "",
      ambito: defaultAmbito,
      tipoControl: "TEXTO",
      catalogoFuente: "",
      opciones: [],
      placeholder: "",
      descripcion: "",
    },
  });
  const tipoControl = useWatch({ control: form.control, name: "tipoControl" });
  const opciones = useWatch({ control: form.control, name: "opciones" });
  const needsOptions =
    tipoControl === "SELECCION" || tipoControl === "SELECCION_MULTIPLE";
  const handleClaveBlur = () => {
    const clave = form.getValues("clave").trim();
    const prop = form.getValues("alfrescoPropiedad").trim();
    if (clave && !prop) {
      form.setValue("alfrescoPropiedad", `${cmmPrefix}:${clave}`, {
        shouldValidate: true,
      });
    }
  };
  const handleAddOption = () => {
    const clean = optionDraft.trim();
    if (!clean) return;
    if (!opciones.includes(clean)) {
      form.setValue("opciones", [...opciones, clean], { shouldValidate: true });
    }
    setOptionDraft("");
  };
  const handleRemoveOption = (opt: string) => {
    form.setValue(
      "opciones",
      opciones.filter((o) => o !== opt),
      { shouldValidate: true },
    );
  };
  const onSubmit = (values: CreateCampoDocumentoFormValues) => {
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
        opciones: needsOptions ? values.opciones : [],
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
            opciones: [],
            placeholder: "",
            descripcion: "",
          });
          setOptionDraft("");
          onClose();
        },
      },
    );
  };

  return {
    optionDraft,
    setOptionDraft,
    create,
    cmmPrefix,
    form,
    tipoControl,
    opciones,
    needsOptions,
    handleClaveBlur,
    handleAddOption,
    handleRemoveOption,
    onSubmit,
  };
}
