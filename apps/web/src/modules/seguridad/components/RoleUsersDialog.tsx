import { Loader2, Users } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/api";
import { useRolDetalleQuery } from "../hooks/useSeguridad";
import type { SeguridadRol } from "../types/seguridad.types";

interface RoleUsersDialogProps {
  rol: SeguridadRol | null;
  onClose: () => void;
}

export function RoleUsersDialog({ rol, onClose }: RoleUsersDialogProps) {
  const detailQuery = useRolDetalleQuery(rol?.name ?? null);

  return (
    <Dialog open={Boolean(rol)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Usuarios con el rol {rol?.name}</DialogTitle>
          <DialogDescription>
            {rol?.description || "Usuarios asignados directamente a este rol en Keycloak."}
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isError && (
          <ErrorAlert message={getApiErrorMessage(detailQuery.error)} />
        )}

        {detailQuery.isLoading ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Cargando usuarios...
          </div>
        ) : (detailQuery.data?.users.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <Users className="size-8 opacity-50" />
            <p>Ningún usuario tiene asignado directamente este rol.</p>
          </div>
        ) : (
          <div className="max-h-72 divide-y overflow-y-auto rounded-md border">
            {detailQuery.data?.users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{user.fullName}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {user.username}
                    {user.email ? ` · ${user.email}` : ""}
                  </p>
                </div>
                <Badge variant={user.enabled ? "default" : "secondary"}>
                  {user.enabled ? "Habilitado" : "Inactivo"}
                </Badge>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
