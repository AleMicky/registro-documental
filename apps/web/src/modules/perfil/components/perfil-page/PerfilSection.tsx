import {
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDate } from "@/lib/format";
import { setupSteps } from "@/modules/perfil/components/perfil-page/setupSteps";
import { usePerfilPageModel } from "@/modules/perfil/hooks/perfil-page/usePerfilPageModel";

interface PerfilSectionProps {
  twoFactor: ReturnType<typeof usePerfilPageModel>["twoFactor"];
  isBusy: ReturnType<typeof usePerfilPageModel>["isBusy"];
  setRemovingCredential: ReturnType<
    typeof usePerfilPageModel
  >["setRemovingCredential"];
  handleToggleSetupRequired: ReturnType<
    typeof usePerfilPageModel
  >["handleToggleSetupRequired"];
  requestSetupMutation: ReturnType<
    typeof usePerfilPageModel
  >["requestSetupMutation"];
  cancelSetupMutation: ReturnType<
    typeof usePerfilPageModel
  >["cancelSetupMutation"];
}

export function PerfilSection({
  twoFactor,
  isBusy,
  setRemovingCredential,
  handleToggleSetupRequired,
  requestSetupMutation,
  cancelSetupMutation,
}: PerfilSectionProps) {
  return (
    <>
      {twoFactor && (
        <>
          <div className="flex flex-col justify-between gap-4 rounded-xl border bg-muted/40 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {twoFactor.adminApiAvailable ? (
                  <Badge
                    variant={twoFactor.enabled ? "default" : "secondary"}
                    className="gap-1"
                  >
                    {twoFactor.enabled ? (
                      <>
                        <ShieldCheck className="size-3.5" />
                        2FA activo
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="size-3.5" />
                        No configurado
                      </>
                    )}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <Smartphone className="size-3.5" />
                    Gestionado en Keycloak
                  </Badge>
                )}
                {twoFactor.setupRequired && (
                  <Badge variant="outline" className="text-xs">
                    Configuración pendiente
                  </Badge>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {twoFactor.enabled
                  ? "Tu cuenta solicitará el código de 6 dígitos de tu aplicación autenticadora al iniciar sesión."
                  : "Activa una aplicación autenticadora (Google Authenticator, Microsoft Authenticator o FreeOTP) desde Keycloak."}
              </p>
            </div>

            <Button size="sm" className="shrink-0 gap-1.5" asChild>
              <a
                href={twoFactor.accountConsoleUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>
                  {twoFactor.enabled
                    ? "Gestionar en Keycloak"
                    : "Configurar en Keycloak"}
                </span>
                <ExternalLink className="size-3.5" />
              </a>
            </Button>
          </div>

          {twoFactor.adminApiAvailable && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Dispositivos autenticadores ({twoFactor.credentials.length})
                </p>
              </div>

              {twoFactor.credentials.length === 0 ? (
                <div className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
                  Aún no tienes dispositivos OTP vinculados a tu cuenta.
                </div>
              ) : (
                <div className="space-y-2">
                  {twoFactor.credentials.map((credential) => (
                    <div
                      key={credential.id}
                      className="flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted text-foreground">
                          <Smartphone className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {credential.label}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {credential.createdAt
                              ? `Registrado el ${formatDate(credential.createdAt)}`
                              : "Autenticador OTP"}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={isBusy}
                        onClick={() => setRemovingCredential(credential)}
                      >
                        <Trash2 className="mr-1.5 size-3.5" />
                        Eliminar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {twoFactor.adminApiAvailable && !twoFactor.enabled && (
            <div className="flex flex-col justify-between gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {twoFactor.setupRequired
                    ? "Configuración obligatoria marcada"
                    : "Exigir 2FA en mi próximo ingreso"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {twoFactor.setupRequired
                    ? "Keycloak requerirá que configures tu código QR antes de permitir nuevos inicios de sesión."
                    : "Activa CONFIGURE_TOTP en tu cuenta para recordar completar el enrolamiento 2FA."}
                </p>
              </div>
              <Button
                type="button"
                variant={twoFactor.setupRequired ? "outline" : "secondary"}
                size="sm"
                className="shrink-0"
                disabled={isBusy}
                onClick={handleToggleSetupRequired}
              >
                {(requestSetupMutation.isPending ||
                  cancelSetupMutation.isPending) && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                {twoFactor.setupRequired
                  ? "Quitar requisito"
                  : "Activar requisito"}
              </Button>
            </div>
          )}

          <Separator />

          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Cómo configurar tu aplicación autenticadora
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {setupSteps.map((item) => (
                <div
                  key={item.step}
                  className="space-y-1.5 rounded-lg border bg-muted/20 p-3"
                >
                  <span className="inline-flex size-6 items-center justify-center rounded-md border bg-background font-mono text-xs font-semibold text-foreground">
                    {item.step}
                  </span>
                  <p className="text-xs font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
