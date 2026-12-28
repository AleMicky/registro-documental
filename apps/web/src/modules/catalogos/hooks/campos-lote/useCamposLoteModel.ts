import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { claveDesdeEtiqueta } from "@/modules/catalogos/components/campo-metadato-form-dialog/campoDatosBase";
import {
  admiteOpciones,
  nombresPegados,
  nuevaFila,
  parsearOpciones,
  sugerirTipo,
} from "@/modules/catalogos/components/campos-lote/camposLote.shared";
import { useCamposDocumentoMutations } from "@/modules/catalogos/hooks/useCamposDocumento";
import { useParametrosRepositorioQuery } from "@/modules/catalogos/hooks/useParametrosRepositorio";
import {
  type CamposLoteFormValues,
  camposLoteSchema,
} from "@/modules/catalogos/schemas/campos-lote.schema";
import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";

export interface CamposLoteModelParams {
  siteId: string;
  onCreated: (claves: string[], obligatorias: string[]) => void;
  onClose: () => void;
}

export function useCamposLoteModel({
  siteId,
  onCreated,
  onClose,
}: CamposLoteModelParams) {
  const { createLote } = useCamposDocumentoMutations();
  const paramsQuery = useParametrosRepositorioQuery(true, true);
  const prefix =
    paramsQuery.data?.find((p) => p.clave === "ALFRESCO_CMM_PREFIX")?.valor ||
    "endedin";
  const [fallos, setFallos] = useState<string[]>([]);
  const form = useForm<CamposLoteFormValues>({
    resolver: zodResolver(camposLoteSchema),
    defaultValues: { filas: [nuevaFila()] },
  });
  const { fields, append, insert, remove, replace } = useFieldArray({
    control: form.control,
    name: "filas",
  });
  const filas = useWatch({ control: form.control, name: "filas" });
  const total = filas.filter((f) => f.etiqueta.trim()).length;
  useTrackUnsavedChanges(total > 0);
  const { dirtyFields } = form.formState;

  const handleNombre = (i: number, etiqueta: string) => {
    if (dirtyFields.filas?.[i]?.tipoControl) return;
    // Un tipo venido del Excel se respeta aunque se corrija el nombre.
    const inicial = fields[i];
    if (inicial.tipoControl !== sugerirTipo(inicial.etiqueta)) return;
    form.setValue(`filas.${i}.tipoControl`, sugerirTipo(etiqueta));
  };

  const handleEnter = (i: number) => {
    // La fila nueva hereda la sección de la anterior.
    const grupo = form.getValues(`filas.${i}.grupo`);
    if (i === fields.length - 1) append(nuevaFila("", grupo));
    else form.setFocus(`filas.${i + 1}.etiqueta`);
  };

  const handlePegar = (i: number, texto: string): boolean => {
    if (!/[\n\t]/.test(texto)) return false;
    const nombres = nombresPegados(texto);
    if (nombres.length === 0) return false;
    const actual = form.getValues(`filas.${i}`);
    const nuevas = nombres.map((n) => nuevaFila(n, actual.grupo));
    const todas = form.getValues("filas");
    // La fila donde se pega se sustituye solo si estaba vacía.
    const desde = actual.etiqueta.trim() ? i + 1 : i;
    if (desde === i) {
      replace([...todas.slice(0, i), ...nuevas, ...todas.slice(i + 1)]);
    } else {
      insert(desde, nuevas);
    }
    return true;
  };

  // Se suman a lo ya escrito; las filas vacías se descartan.
  const handleImportar = (nuevas: CamposLoteFormValues["filas"]) => {
    const escritas = form.getValues("filas").filter((f) => f.etiqueta.trim());
    replace([...escritas, ...nuevas]);
  };

  const onSubmit = form.handleSubmit((values) => {
    setFallos([]);
    const llenas = values.filas.filter((f) => f.etiqueta);
    createLote.mutate(
      llenas.map((f, i) => {
        const clave = claveDesdeEtiqueta(f.etiqueta);
        return {
          siteId,
          clave,
          etiqueta: f.etiqueta,
          alfrescoPropiedad: `${prefix}:${clave}`,
          ambito: "DOCUMENTO" as const,
          tipoControl: f.tipoControl,
          grupo: f.grupo,
          opciones: admiteOpciones(f.tipoControl)
            ? parsearOpciones(f.opciones)
            : undefined,
          // Van después de los campos existentes y en el orden escrito.
          orden: 101 + i,
        };
      }),
      {
        onSuccess: ({ creados, errores }) => {
          onCreated(
            creados.map((c) => c.clave),
            creados
              .filter((c) => llenas[c.indice].obligatorio)
              .map((c) => c.clave),
          );
          const sinSync = creados.filter(
            (c) => c.alfrescoSync && !c.alfrescoSync.synced,
          );
          if (sinSync.length > 0) {
            toast.error(
              `${sinSync.length} campo(s) sin sincronizar con Alfresco`,
              sinSync.map((c) => c.etiqueta).join(", "),
            );
          }
          const sinOpciones = creados.filter(
            (c) => c.opcionesConError.length > 0,
          );
          if (sinOpciones.length > 0) {
            toast.error(
              "Algunas opciones no se crearon",
              sinOpciones
                .map((c) => `${c.etiqueta}: ${c.opcionesConError.join(", ")}`)
                .join(" · "),
            );
          }
          if (creados.length > 0) {
            toast.success(
              `${creados.length} campo(s) creados`,
              "Guarde la configuración para aplicarlos a la carpeta.",
            );
          }
          if (errores.length === 0) {
            onClose();
            return;
          }
          // Solo quedan en la tabla los que fallaron, para corregirlos.
          replace(errores.map((e) => llenas[e.indice]));
          setFallos(errores.map((e) => `${e.etiqueta}: ${e.mensaje}`));
        },
        onError: (err) => setFallos([getApiErrorMessage(err)]),
      },
    );
  });

  return {
    form,
    fields,
    append,
    remove,
    total,
    fallos,
    isPending: createLote.isPending,
    paramsLoading: paramsQuery.isLoading,
    handleNombre,
    handleEnter,
    handlePegar,
    handleImportar,
    onSubmit,
  };
}

export type CamposLoteModel = ReturnType<typeof useCamposLoteModel>;
