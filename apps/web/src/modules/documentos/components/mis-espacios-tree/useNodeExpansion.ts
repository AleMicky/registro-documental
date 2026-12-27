import { useState } from "react";

/** Abre el nodo si está en la ruta seleccionada, respetando el cierre manual. */
export function useNodeExpansion(
  isOnPath: boolean,
  selectedFolderId: string | null,
) {
  const [manual, setManual] = useState<{
    expanded: boolean;
    selection: string | null;
  } | null>(null);

  const expanded =
    isOnPath && manual?.selection !== selectedFolderId
      ? true
      : (manual?.expanded ?? false);

  const toggle = () =>
    setManual({ expanded: !expanded, selection: selectedFolderId });

  return { expanded, toggle };
}
