/**
 * Tabla estilo explorador: sin borde propio, cabecera discreta y filas densas.
 * Llega al borde del panel; la selección y la paginación, no.
 */
export const EXPLORER_TABLE_CONTAINER_CLASS =
  "[&_.mb-3]:mx-3 [&_.mb-3]:mb-1.5 [&_.mt-4]:mt-0 [&_.mt-4]:px-3 [&_.mt-4]:py-3 [&_[data-slot=table-container]]:rounded-none [&_[data-slot=table-container]]:border-0";

export const EXPLORER_TABLE_CLASS =
  "[&_thead]:bg-transparent [&_th]:h-8 [&_th]:px-3 [&_th]:text-xs [&_th]:font-medium [&_th]:normal-case [&_th]:tracking-normal [&_th_button]:text-xs [&_th_button]:font-medium [&_th_button]:normal-case [&_th_button]:tracking-normal [&_td]:px-3 [&_td]:py-1.5";
