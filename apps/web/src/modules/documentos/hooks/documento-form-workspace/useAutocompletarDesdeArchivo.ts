import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { fechaDeHoy } from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../../schemas";
import { leerMetadatosArchivo } from "../../utils/metadatos-archivo";

type Campo =
  | "titulo"
  | "descripcion"
  | "elaboro"
  | "fechaDocumento"
  | "palabrasClave";

/**
 * Rellena la ficha con las propiedades del archivo adjunto. Nunca pisa lo que
 * el usuario escribió y solo toca los campos que el formulario muestra.
 */
export function useAutocompletarDesdeArchivo(
  form: UseFormReturn<DocumentoFichaFormValues>,
  file: File | null,
  camposVisibles: string[],
) {
  const [resultado, setResultado] = useState<{
    file: File;
    campos: string[];
  } | null>(null);
  const puestos = useRef<Partial<Record<Campo, string>>>({});
  const ultimo = useRef<{ file: File; nombre: string } | null>(null);
  const clavesVisibles = camposVisibles.join("|");

  useEffect(() => {
    if (!file) return;
    let cancelado = false;
    const visibles = new Set(clavesVisibles.split("|"));
    const nombre = file.name.replace(/\.[^.]+$/, "");

    // Al cambiar de archivo, el título automático del anterior deja de valer.
    if (ultimo.current?.file !== file) {
      const automaticos = [ultimo.current?.nombre, puestos.current.titulo];
      if (automaticos.includes(form.getValues("titulo"))) {
        form.setValue("titulo", nombre, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      ultimo.current = { file, nombre };
    }

    void leerMetadatosArchivo(file)
      .catch(() => null)
      .then((meta) => {
        if (cancelado || !meta) return;
        const hechos: string[] = [];
        const poner = (
          campo: Campo,
          etiqueta: string,
          valor: string | string[] | undefined,
          porDefecto = "",
        ) => {
          if (!valor?.length) return;
          const actual = String(form.getValues(campo) ?? "");
          const propio = puestos.current[campo];
          // Ya lo puso una pasada anterior (p. ej. al cargar la carpeta).
          if (actual === String(valor) && propio === actual) {
            hechos.push(etiqueta);
            return;
          }
          if (!["", porDefecto, propio].includes(actual)) return;
          form.setValue(campo, valor, {
            shouldDirty: true,
            shouldValidate: true,
          });
          puestos.current[campo] = String(valor);
          hechos.push(etiqueta);
        };

        poner("titulo", "título", meta.titulo?.slice(0, 255), nombre);
        if (visibles.has("descripcion")) {
          poner("descripcion", "descripción", meta.descripcion?.slice(0, 2000));
        }
        if (visibles.has("elaboro")) {
          poner("elaboro", "elaboró", meta.autor?.slice(0, 200));
        }
        if (visibles.has("palabrasClave")) {
          poner("palabrasClave", "palabras clave", meta.palabrasClave);
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(meta.fecha ?? "")) {
          poner("fechaDocumento", "fecha", meta.fecha, fechaDeHoy());
        }
        setResultado({ file, campos: hechos });
      });

    return () => {
      cancelado = true;
    };
  }, [file, clavesVisibles, form]);

  return {
    campos: resultado && resultado.file === file ? resultado.campos : [],
    /** true si ese valor salió del archivo y nadie lo cambió. */
    esDelArchivo: (clave: string, actual: string) =>
      puestos.current[clave as Campo]?.split(",").join(", ") === actual ||
      puestos.current[clave as Campo] === actual,
  };
}
