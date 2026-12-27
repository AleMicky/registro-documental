import { type DataTableColumnDef } from "@/components/common";
import {
  type FolderItemActionHandlers,
  FolderItemActions,
} from "@/modules/documentos/components/folder-documentos-table/FolderItemActions";
import type { FolderDocumentItem } from "@/modules/documentos/types";

export function buildFolderDocumentosActionsColumn(
  handlers: FolderItemActionHandlers,
): DataTableColumnDef<FolderDocumentItem> {
  return {
    id: "actions",
    enableSorting: false,
    enableHiding: false,
    meta: {
      label: "Acciones",
      className: "w-px text-right",
    },
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <FolderItemActions item={row.original} {...handlers} />,
  };
}
