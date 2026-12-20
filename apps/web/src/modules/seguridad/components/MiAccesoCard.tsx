import { Lock, ShieldCheck, Smartphone, UserCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SeguridadAccesoResponse } from "../types/seguridad.types";

interface MiAccesoCardProps {
  acceso: SeguridadAccesoResponse;
}

export function MiAccesoCard({ acceso }: MiAccesoCardProps) {
  const { user, canManageSecurity, requiredAdminRoles } = acceso;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCircle2 className="size-5 text-primary" />
            Mi acceso institucional
          </CardTitle>
          <CardDescription>
            Sesión autenticada con Keycloak para {user.name || user.username}.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link to="/perfil">
              <Smartphone className="size-3.5" />
              <span>Mi perfil y 2FA</span>
            </Link>
          </Button>
          <Badge
            variant={canManageSecurity ? "default" : "secondary"}
            className="gap-1"
          >
            {canManageSecurity ? (
              <>
                <ShieldCheck className="size-3.5" />
                Administrador de seguridad
              </>
            ) : (
              <>
                <Lock className="size-3.5" />
                Acceso estándar
              </>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Usuario</p>
            <p className="font-medium">{user.username}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Nombre</p>
            <p className="font-medium">{user.name || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Correo electrónico</p>
            <p className="font-medium">{user.email || "—"}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Roles asignados en sesión</p>
          <div className="flex flex-wrap gap-1.5">
            {user.roles.length > 0 ? (
              user.roles.map((role) => (
                <Badge key={role} variant="outline" className="font-mono text-xs">
                  {role}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">
                Sin roles visibles en el token actual.
              </span>
            )}
          </div>
        </div>

        {!canManageSecurity && (
          <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            Para crear o modificar usuarios, roles y grupos en Keycloak necesitas
            tener asignado el rol{" "}
            <span className="font-mono font-medium text-foreground">
              {requiredAdminRoles.join(" / ")}
            </span>
            .
          </div>
        )}
      </CardContent>
    </Card>
  );
}
