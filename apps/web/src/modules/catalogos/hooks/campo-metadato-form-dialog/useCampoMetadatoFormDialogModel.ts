import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import { useCamposDocumentoMutations } from "@/modules/catalogos/hooks/useCamposDocumento";
import { useParametrosRepositorioQuery } from "@/modules/catalogos/hooks/useParametrosRepositorio";
import {
  type CreateCampoDocumentoFormValues,
  createCampoDocumentoSchema,
  parseOpcion,
} from "@/modules/catalogos/schemas/campos-documento.schema";
import { type CampoMetadatoFormDialogProps } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogProps";

export function useCampoMetadatoFormDialogModel({
  open,
  campo,
  defaultAmbito = "DOCUMENTO",
  onClose,
}: CampoMetadatoFormDialogProps) {
  const [codeDraft, setCodeDraft] = useState("");
  const [optionDraft, setOptionDraft] = useState("");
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
      opciones: campo?.opciones ?? [],
      placeholder: campo?.placeholder ?? "",
      descripcion: campo?.descripcion ?? "",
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
    const codigo = codeDraft.trim();
    const valor = optionDraft.trim();
    if (!codigo || !valor) return;
    // La coma separa los valores en selección múltiple y "|" separa código y valor.
    if (/[|,]/.test(codigo)) {
      form.setError("opciones", {
        message: 'El código no puede contener "," ni "|".',
      });
      return;
    }
    if (opciones.some((o) => parseOpcion(o).value === codigo)) {
      form.setError("opciones", {
        message: `Ya existe una opción con el código "${codigo}".`,
      });
      return;
    }
    form.setValue("opciones", [...opciones, `${codigo}|${valor}`], {
      shouldValidate: true,
    });
    setCodeDraft("");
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
    if (campo) {
      update.mutate(
        {
          id: campo.id,
          payload: {
            etiqueta: values.etiqueta,
            placeholder: values.placeholder || null,
            ...(needsOptions && { opciones: values.opciones }),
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
          setCodeDraft("");
          setOptionDraft("");
          onClose();
        },
      },
    );
  };

  return {
    codeDraft,
    setCodeDraft,
    optionDraft,
    setOptionDraft,
    mutation,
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
