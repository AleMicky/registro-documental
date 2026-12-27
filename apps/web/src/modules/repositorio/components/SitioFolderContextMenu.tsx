import {
  Copy,
  FolderKanban,
  FolderLock,
  FolderPlus,
  ListPlus,
  MessageSquare,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import { type ReactElement, useRef } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export type CarpetaAccion =
  | "crear"
  | "crear-varias"
  | "plantilla"
  | "acl"
  | "tags"
  | "comentarios"
  | "renombrar"
  | "copiar-id"
  | "eliminar";

interface SitioFolderContextMenuProps {
  canRenameOrDelete: boolean;
  onOpen: () => void;
  onAction: (accion: CarpetaAccion) => void;
  children: ReactElement;
}

export function SitioFolderContextMenu({
  canRenameOrDelete,
  onOpen,
  onAction,
  children,
}: SitioFolderContextMenuProps) {
  // La acción se ejecuta cuando el menú ya cerró, para que el diálogo que abra
  // no pierda el foco al devolverlo el menú.
  const pendiente = useRef<CarpetaAccion | null>(null);

  const item = (
    accion: CarpetaAccion,
    texto: string,
    Icono: typeof Copy,
    variant?: "destructive",
  ) => (
    <ContextMenuItem
      className="text-xs"
      variant={variant}
      onSelect={() => {
        pendiente.current = accion;
      }}
    >
      <Icono className="size-3.5" />
      {texto}
    </ContextMenuItem>
  );

  return (
    <ContextMenu onOpenChange={(open) => open && onOpen()}>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent
        className="w-48"
        onCloseAutoFocus={(event) => {
          const accion = pendiente.current;
          if (!accion) return;
          pendiente.current = null;
          event.preventDefault();
          onAction(accion);
        }}
      >
        {item("crear", "Nueva subcarpeta", FolderPlus)}
        {item("crear-varias", "Crear varias", ListPlus)}
        {item("plantilla", "Aplicar plantilla", FolderKanban)}
        <ContextMenuSeparator />
        {item("acl", "Permisos ACL", FolderLock)}
        {item("tags", "Etiquetas", Tag)}
        {item("comentarios", "Comentarios", MessageSquare)}
        <ContextMenuSeparator />
        {canRenameOrDelete && item("renombrar", "Renombrar", Pencil)}
        {item("copiar-id", "Copiar nodeId", Copy)}
        {canRenameOrDelete && (
          <>
            <ContextMenuSeparator />
            {item("eliminar", "Eliminar", Trash2, "destructive")}
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
