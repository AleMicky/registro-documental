import {
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
  UserCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMiTwoFactorQuery } from "../hooks/useSeguridad";
import type { SeguridadAccesoResponse } from "../types/seguridad.types";

interface MiAccesoCardProps {
  acceso: SeguridadAccesoResponse;
}

export function MiAccesoCard({ acceso }: MiAccesoCardProps) {
  const { user, canManageSecurity, requiredAdminRoles } = acceso;
  const twoFactorQuery = useMiTwoFactorQuery();
  const twoFactor = twoFactorQuery.data;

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
        <Badge variant={canManageSecurity ? "default" : "secondary"} className="gap-1">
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

        {twoFactor && (
          <div className="flex flex-col justify-between gap-3 rounded-lg border bg-muted/40 p-3.5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <Smartphone className="size-4 text-muted-foreground" />
                  Doble factor de autenticación (2FA)
                </span>
                {twoFactor.adminApiAvailable ? (
                  <Badge
                    variant={twoFactor.enabled ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {twoFactor.enabled
                      ? "Activo"
                      : twoFactor.setupRequired
                        ? "Configuración pendiente"
                        : "No configurado"}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs">
                    Gestionado en Keycloak
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {twoFactor.enabled
                  ? "Tu cuenta utiliza códigos temporales OTP de aplicación autenticadora al iniciar sesión."
                  : "Activa una aplicación autenticadora (Google Authenticator, Microsoft Authenticator o FreeOTP) desde tu cuenta de Keycloak."}
              </p>
            </div>

            <Button variant="outline" size="sm" className="shrink-0 gap-1.5" asChild>
              <a
                href={twoFactor.accountConsoleUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{twoFactor.enabled ? "Gestionar 2FA" : "Configurar 2FA"}</span>
                <ExternalLink className="size-3.5" />
              </a>
            </Button>
          </div>
        )}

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
