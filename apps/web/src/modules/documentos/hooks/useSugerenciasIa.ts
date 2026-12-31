import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { type CatCampoDocumentoItem, fechaDeHoy } from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../schemas";
import { sugerirMetadatos } from "../services/sugerencias-ia.service";
import { repartirSugerencias } from "../utils/repartir-sugerencias";
import { valorDeCampo } from "../utils/valor-de-campo";
import { useCampoFicha } from "./useCampoFicha";

const CAMPOS_BASE = ["titulo", "fechaDocumento"];

const nombreSinExtension = (file: File) => file.name.replace(/\.[^.]+$/, "");

interface SugerenciasIaParams {
  form: UseFormReturn<DocumentoFichaFormValues>;
  file: File | null;
  /** false mientras se revisa o se guarda: ya no se toca la ficha. */
  editable: boolean;
  campos: CatCampoDocumentoItem[];
  camposVisibles: string[];
  parentFolderId?: string;
  expedienteId?: string;
  /** Lo que se tomó de las propiedades del archivo. */
  esDelArchivo: (clave: string, actual: string) => boolean;
}

interface ResultadoSugerencia {
  file: File;
  aplicados: string[];
  conservados: string[];
  ocr: boolean;
  recortado: boolean;
}

/** Rellena la ficha con lo que la IA local lee del archivo, sin guardarla. */
export function useSugerenciasIa(params: SugerenciasIaParams) {
  const { form, file, editable, campos, esDelArchivo } = params;
  const { escribir } = useCampoFicha(form);
  const [resultado, setResultado] = useState<ResultadoSugerencia | null>(null);
  const puestos = useRef(new Map<string, string>());
  const vigente = useRef<File | null>(null);
  const anterior = useRef(file);
  const ultimos = useRef({ campos, escribir });
  useEffect(() => {
    vigente.current = editable ? file : null;
    ultimos.current = { campos, escribir };
  });

  const { mutate, variables, isPending, error } = useMutation({
    mutationFn: sugerirMetadatos,
    onSuccess: ({ valores, ocr, recortado }, enviado) => {
      // Se cambió de archivo o se pasó al resumen mientras respondía.
      if (vigente.current !== enviado.file) return;
      const values = form.getValues();
      const nombre = nombreSinExtension(enviado.file);
      const visibles = new Set([...CAMPOS_BASE, ...params.camposVisibles]);
      if (values.fechaNoIdentificada) visibles.delete("fechaDocumento");

      const { aplicar, conservados } = repartirSugerencias({
        valores,
        campos,
        visibles,
        leer: (campo) => valorDeCampo(values, campo),
        esAutomatico: (clave, actual) =>
          puestos.current.get(clave) === actual ||
          esDelArchivo(clave, actual) ||
          (clave === "titulo" && actual === nombre) ||
          (clave === "fechaDocumento" && actual === fechaDeHoy()),
      });
      for (const { campo, valor } of aplicar) {
        escribir(campo, valor);
        puestos.current.set(campo.clave, valor);
      }
      void form.trigger("titulo");
      setResultado({
        file: enviado.file,
        aplicados: aplicar.map((a) => a.campo.etiqueta),
        conservados: conservados.map((c) => c.campo.etiqueta),
        ocr,
        recortado,
      });
    },
  });

  // Lo que se leyó de un archivo no vale para el siguiente.
  useEffect(() => {
    if (anterior.current === file) return;
    anterior.current = file;
    const inicial: Record<string, string> = {
      titulo: file ? nombreSinExtension(file) : "",
      fechaDocumento: fechaDeHoy(),
    };
    for (const campo of ultimos.current.campos) {
      const puesto = puestos.current.get(campo.clave);
      if (puesto && valorDeCampo(form.getValues(), campo) === puesto) {
        ultimos.current.escribir(campo, inicial[campo.clave] ?? "");
      }
    }
    puestos.current.clear();
  }, [file, form]);

  const deEsteArchivo = Boolean(file) && variables?.file === file;
  return {
    sugerir: () => {
      if (!file) return;
      setResultado(null);
      mutate({
        file,
        parentFolderId: params.parentFolderId,
        expedienteId: params.expedienteId,
      });
    },
    isPending: isPending && deEsteArchivo,
    error: deEsteArchivo ? error : null,
    resultado: resultado?.file === file ? resultado : null,
  };
}
