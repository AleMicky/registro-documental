import {
  CheckCircle2,
  ExternalLink,
  FolderTree,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ConfirmDialog,
  ErrorAlert,
  PageContainer,
  PageHeader,
} from "@/components/common";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAuthStore } from "@/store";
import {
  useCancelMyTwoFactorSetupMutation,
  useMyProfileQuery,
  useRemoveMyTwoFactorCredentialMutation,
  useRequestMyTwoFactorSetupMutation,
} from "../hooks/usePerfil";
import type { MyTwoFactorCredential } from "../types/perfil.types";

const setupSteps = [
  {
    step: "1",
    title: "Abre tu cuenta en Keycloak",
    description:
      "Haz clic en «Configurar en Keycloak» e inicia sesión con tus credenciales institucionales.",
  },
  {
    step: "2",
    title: "Escanea el código QR",
    description:
      "Ve a Seguridad de la cuenta → Inicio de sesión y vincula Google Authenticator, Microsoft Authenticator o FreeOTP.",
  },
  {
    step: "3",
    title: "Verifica el estado aquí",
    description:
      "Al volver, presiona «Actualizar estado» para confirmar que tu autenticador quedó activo.",
  },
];

export function PerfilPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [removingCredential, setRemovingCredential] =
    useState<MyTwoFactorCredential | null>(null);

  const profileQuery = useMyProfileQuery();
  const requestSetupMutation = useRequestMyTwoFactorSetupMutation();
  const cancelSetupMutation = useCancelMyTwoFactorSetupMutation();
  const removeCredentialMutation = useRemoveMyTwoFactorCredentialMutation();

  const profile = profileQuery.data;
  const twoFactor = profile?.twoFactor;
  const isBusy =
    requestSetupMutation.isPending ||
    cancelSetupMutation.isPending ||
    removeCredentialMutation.isPending;

  const displayName =
    profile?.user.name || authUser?.name || authUser?.username || "Usuario ENDE";
  const displayUsername = profile?.user.username || authUser?.username || "—";
  const displayEmail = profile?.user.email || authUser?.email || "—";
  const displayRoles = profile?.user.roles ?? authUser?.roles ?? [];

  const handleLogout = () => {
    void logout().then(() => {
      navigate("/login", { replace: true });
    });
  };

  const handleToggleSetupRequired = () => {
    if (!twoFactor) return;
    setActionError(null);
    setActionSuccess(null);

    if (twoFactor.setupRequired) {
      cancelSetupMutation.mutate(undefined, {
        onSuccess: () => {
          setActionSuccess(
            "Se canceló la exigencia pendiente de configurar 2FA.",
          );
        },
        onError: (error) => setActionError(getApiErrorMessage(error)),
      });
    } else {
      requestSetupMutation.mutate(undefined, {
        onSuccess: () => {
          setActionSuccess(
            "Se marcó tu cuenta para configurar 2FA. Abre Keycloak Account para escanear el código QR.",
          );
        },
        onError: (error) => setActionError(getApiErrorMessage(error)),
      });
    }
  };

  const handleConfirmRemoveCredential = () => {
    if (!removingCredential) return;
    setActionError(null);
    setActionSuccess(null);

    removeCredentialMutation.mutate(removingCredential.id, {
      onSuccess: () => {
        const label = removingCredential.label;
        setRemovingCredential(null);
        setActionSuccess(`Se eliminó el dispositivo «${label}» de tu cuenta.`);
      },
      onError: (error) => {
        setRemovingCredential(null);
        setActionError(getApiErrorMessage(error));
      },
    });
  };

  return (
    <PageContainer>
      <PageHeader
        title="Mi perfil"
        description="Consulta tu cuenta institucional y configura tu autenticación de doble factor (2FA)."
      />

      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      {profileQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Cargando información de tu perfil...
        </div>
      ) : profileQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(profileQuery.error)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader className="space-y-4">
              <div className="flex items-center gap-3.5">
                <Avatar className="size-12 rounded-xl border border-border">
                  <AvatarFallback className="rounded-xl text-sm font-semibold">
                    {authUser?.initials ?? "EN"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <CardTitle className="truncate text-lg">
                    {displayName}
                  </CardTitle>
                  <CardDescription className="truncate font-mono text-xs">
                    @{displayUsername}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="size-3.5" />
                    Correo electrónico
                  </span>
                  {profile?.emailVerified && (
                    <Badge variant="outline" className="gap-1 text-[11px]">
                      <CheckCircle2 className="size-3" />
                      Verificado
                    </Badge>
                  )}
                </div>
                <p className="font-medium text-foreground">{displayEmail}</p>
                {profile?.createdAt && (
                  <p className="text-xs text-muted-foreground">
                    Cuenta creada el {formatDate(profile.createdAt)}
                  </p>
                )}
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Shield className="size-3.5" />
                  Roles asignados
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {displayRoles.length > 0 ? (
                    displayRoles.map((role) => (
                      <Badge
                        key={role}
                        variant="outline"
                        className="font-mono text-xs"
                      >
                        {role}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Sin roles asignados.
                    </span>
                  )}
                </div>
              </div>

              {profile && profile.groups.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <FolderTree className="size-3.5" />
                      Grupos institucionales
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.groups.map((group) => (
                        <Badge
                          key={group.id}
                          variant="secondary"
                          className="text-xs"
                        >
                          {group.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>

            <CardFooter className="flex flex-wrap justify-between gap-2 border-t pt-4">
              {twoFactor?.accountConsoleUrl && (
                <Button variant="outline" size="sm" className="gap-1.5" asChild>
                  <a
                    href={twoFactor.accountConsoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <KeyRound className="size-3.5" />
                    <span>Cuenta Keycloak</span>
                    <ExternalLink className="size-3" />
                  </a>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-muted-foreground hover:text-foreground"
                onClick={handleLogout}
              >
                <LogOut className="size-3.5" />
                <span>Cerrar sesión</span>
              </Button>
            </CardFooter>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Smartphone className="size-5 text-primary" />
                  Autenticación de doble factor (2FA)
                </CardTitle>
                <CardDescription>
                  Protege tu acceso solicitando un código temporal de 6 dígitos
                  en cada inicio de sesión.
                </CardDescription>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5"
                disabled={profileQuery.isFetching}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  void profileQuery.refetch();
                }}
              >
                <RefreshCw
                  className={`size-3.5 ${profileQuery.isFetching ? "animate-spin" : ""}`}
                />
                <span>Actualizar estado</span>
              </Button>
            </CardHeader>

            <CardContent className="space-y-6">
              {twoFactor && (
                <>
                  <div className="flex flex-col justify-between gap-4 rounded-xl border bg-muted/40 p-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {twoFactor.adminApiAvailable ? (
                          <Badge
                            variant={
                              twoFactor.enabled ? "default" : "secondary"
                            }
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
                          Dispositivos autenticadores (
                          {twoFactor.credentials.length})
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
                                onClick={() =>
                                  setRemovingCredential(credential)
                                }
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
                        variant={
                          twoFactor.setupRequired ? "outline" : "secondary"
                        }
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
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removingCredential)}
        title={`Eliminar autenticador «${removingCredential?.label ?? ""}»`}
        description="Si eliminas este dispositivo y no tienes otro autenticador registrado, tu cuenta dejará de solicitar código 2FA al iniciar sesión hasta que vincules uno nuevo."
        confirmLabel="Eliminar dispositivo"
        isLoading={removeCredentialMutation.isPending}
        onCancel={() => setRemovingCredential(null)}
        onConfirm={handleConfirmRemoveCredential}
      />
    </PageContainer>
  );
}
