import {
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  useClearRequireUsuarioTwoFactorMutation,
  useRequireUsuarioTwoFactorMutation,
  useResetUsuarioTwoFactorMutation,
  useUsuarioTwoFactorQuery,
} from "@/modules/seguridad/hooks/useUsuarios";
import { type UsuarioTwoFactorDialogProps } from "@/modules/seguridad/components/usuario-two-factor-dialog/UsuarioTwoFactorDialogProps";

export function UsuarioTwoFactorDialog({
  usuario,
  onClose,
}: UsuarioTwoFactorDialogProps) {
  const [requireAfterReset, setRequireAfterReset] = useState(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const statusQuery = useUsuarioTwoFactorQuery(usuario?.id ?? null);
  const requireMutation = useRequireUsuarioTwoFactorMutation();
  const clearRequireMutation = useClearRequireUsuarioTwoFactorMutation();
  const resetMutation = useResetUsuarioTwoFactorMutation();

  const status = statusQuery.data;
  const isBusy =
    requireMutation.isPending ||
    clearRequireMutation.isPending ||
    resetMutation.isPending;

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setFeedbackError(null);
      setFeedbackSuccess(null);
      onClose();
    }
  };

  const handleToggleRequire = () => {
    if (!usuario || !status) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);

    if (status.setupRequired) {
      clearRequireMutation.mutate(usuario.id, {
        onSuccess: () => {
          setFeedbackSuccess(
            "Se quitó la exigencia pendiente de configurar 2FA para este usuario.",
          );
        },
        onError: (error) => setFeedbackError(getApiErrorMessage(error)),
      });
    } else {
      requireMutation.mutate(usuario.id, {
        onSuccess: () => {
          setFeedbackSuccess(
            "Se activó la exigencia de configurar 2FA (CONFIGURE_TOTP) en Keycloak.",
          );
        },
        onError: (error) => setFeedbackError(getApiErrorMessage(error)),
      });
    }
  };

  const handleResetTwoFactor = () => {
    if (!usuario) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);

    resetMutation.mutate(
      { id: usuario.id, requireSetup: requireAfterReset },
      {
        onSuccess: (result) => {
          setFeedbackSuccess(
            `Se eliminaron ${result.removedCount} autenticador(es) OTP en Keycloak${
              requireAfterReset ? " y se exigió nueva configuración 2FA." : "."
            }`,
          );
        },
        onError: (error) => setFeedbackError(getApiErrorMessage(error)),
      },
    );
  };

  return (
    <Dialog open={Boolean(usuario)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="size-4" />
            Doble factor de autenticación (2FA)
          </DialogTitle>
          <DialogDescription>
            Gestiona el estado OTP en Keycloak para{" "}
            <span className="font-mono font-medium text-foreground">
              {usuario?.username}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        {feedbackError && <ErrorAlert message={feedbackError} />}
        {feedbackSuccess && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {feedbackSuccess}
          </div>
        )}

        {statusQuery.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Consultando estado 2FA en Keycloak...
          </div>
        ) : statusQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(statusQuery.error)} />
        ) : status ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3.5">
              <div className="space-y-0.5">
                <p className="text-xs text-muted-foreground">Estado actual</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={status.enabled ? "default" : "secondary"}
                    className="gap-1"
                  >
                    {status.enabled ? (
                      <>
                        <ShieldCheck className="size-3" />
                        2FA activo
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="size-3" />
                        Sin autenticador OTP
                      </>
                    )}
                  </Badge>
                  {status.setupRequired && (
                    <Badge variant="outline" className="text-xs">
                      Configuración obligatoria pendiente
                    </Badge>
                  )}
                </div>
              </div>

              <Button variant="outline" size="sm" asChild>
                <a
                  href={status.accountConsoleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Keycloak Account</span>
                  <ExternalLink className="ml-1.5 size-3.5" />
                </a>
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Dispositivos autenticadores registrados (
                {status.credentials.length})
              </p>
              {status.credentials.length === 0 ? (
                <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                  El usuario aún no ha vinculado ninguna aplicación
                  autenticadora (Google Authenticator, Microsoft Authenticator o
                  FreeOTP).
                </div>
              ) : (
                <div className="space-y-2">
                  {status.credentials.map((cred) => (
                    <div
                      key={cred.id}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Smartphone className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                          {cred.label}
                        </span>
                      </div>
                      <span className="text-muted-foreground">
                        {cred.createdAt ? formatDate(cred.createdAt) : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3.5">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">
                  {status.setupRequired
                    ? "Exigencia de 2FA activa"
                    : "Exigir configuración de 2FA"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {status.setupRequired
                    ? "Keycloak pedirá configurar OTP antes de permitir el ingreso."
                    : "Agrega CONFIGURE_TOTP al usuario para obligarlo a configurar su app autenticadora."}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={status.setupRequired ? "outline" : "default"}
                disabled={isBusy}
                onClick={handleToggleRequire}
              >
                {(requireMutation.isPending ||
                  clearRequireMutation.isPending) && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                {status.setupRequired ? "Quitar requisito" : "Exigir 2FA"}
              </Button>
            </div>

            {status.credentials.length > 0 && (
              <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    Restablecer autenticador OTP
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Útil si el usuario perdió o cambió de teléfono. Eliminará
                    las credenciales OTP actuales en Keycloak.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Label
                    htmlFor="require-after-reset"
                    className="text-xs font-normal text-muted-foreground"
                  >
                    Exigir configurar un nuevo 2FA al próximo ingreso
                  </Label>
                  <Switch
                    id="require-after-reset"
                    checked={requireAfterReset}
                    onCheckedChange={setRequireAfterReset}
                  />
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isBusy}
                  onClick={handleResetTwoFactor}
                >
                  {resetMutation.isPending ? (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="mr-1.5 size-3.5" />
                  )}
                  Eliminar OTP actual
                </Button>
              </div>
            )}
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
