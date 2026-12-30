import { type UseFormReturn, useWatch } from "react-hook-form";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";
import type { ChecklistItem } from "@/modules/documentos/components/form";
import { findMissingFolderRequiredFields } from "@/modules/documentos/components/form/carpeta-defaults.util";
import type { DocumentoFichaFormValues } from "@/modules/documentos/schemas";
import { camposDelMotor } from "@/modules/documentos/utils/campos-motor";

/** Campos con control propio en la ficha, fuera del motor de formularios. */
const CAMPOS_FIJOS = [
  "tipoDocumental",
  "estado",
  "confidencialidad",
  "descripcion",
];

interface ChecklistFichaParams {
  form: UseFormReturn<DocumentoFichaFormValues>;
  isCreate: boolean;
  isEdit: boolean;
  selectedFile: File | null;
  campos: CatCampoDocumentoItem[];
  camposVisibles?: string[];
  camposObligatorios?: string[];
}

/** Obligatorios de la ficha: archivo, título y los que exige la carpeta. */
export function useChecklistFicha({
  form,
  isCreate,
  isEdit,
  selectedFile,
  campos,
  camposVisibles,
  camposObligatorios = [],
}: ChecklistFichaParams): ChecklistItem[] {
  const values = useWatch({
    control: form.control,
  }) as DocumentoFichaFormValues;

  const etiquetas = new Map(campos.map((c) => [c.clave, c.etiqueta]));
  const delMotor = camposDelMotor(campos, camposVisibles);
  // Los de la carpeta más los que el formulario marca con asterisco.
  const claves = new Set([
    ...camposObligatorios,
    ...delMotor.filter((c) => c.obligatorioPorDefecto).map((c) => c.clave),
  ]);
  claves.delete("titulo"); // Siempre es obligatorio y va primero.

  if (isEdit) {
    // Al editar no se exige lo que el formulario no permite completar.
    const editables = new Set([
      ...delMotor.map((c) => c.clave),
      ...CAMPOS_FIJOS.filter((clave) => camposVisibles?.includes(clave)),
    ]);
    for (const clave of claves) {
      if (!editables.has(clave)) claves.delete(clave);
    }
  }
  // Un interruptor sin tocar ya se muestra como "No": no cuenta como vacío.
  const interruptores = new Set(
    campos.filter((c) => c.tipoControl === "BOOLEANO").map((c) => c.clave),
  );

  return [
    ...(isCreate
      ? [
          {
            id: "doc-file-dropzone",
            label: "Archivo adjunto",
            done: Boolean(selectedFile),
          },
        ]
      : []),
    {
      id: "doc-titulo",
      label: "Título documental",
      done: Boolean(values.titulo?.trim()),
    },
    ...[...claves].map((clave) => ({
      id: `doc-${clave}`,
      label: etiquetas.get(clave) ?? clave,
      done:
        (isEdit && interruptores.has(clave)) ||
        findMissingFolderRequiredFields(values, [clave]).length === 0,
    })),
  ];
}
