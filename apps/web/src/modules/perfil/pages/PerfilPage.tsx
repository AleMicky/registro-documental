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
  Smartphone,
} from "lucide-react";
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
import { usePerfilPageModel } from "@/modules/perfil/hooks/perfil-page/usePerfilPageModel";
import { PerfilSection } from "@/modules/perfil/components/perfil-page/PerfilSection";

export function PerfilPage() {
  const m0 = usePerfilPageModel();
  const {
    authUser,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    removingCredential,
    setRemovingCredential,
    profileQuery,
    requestSetupMutation,
    cancelSetupMutation,
    removeCredentialMutation,
    profile,
    twoFactor,
    isBusy,
    displayName,
    displayUsername,
    displayEmail,
    displayRoles,
    handleLogout,
    handleToggleSetupRequired,
    handleConfirmRemoveCredential,
  } = m0;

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
              <PerfilSection
                twoFactor={twoFactor}
                isBusy={isBusy}
                setRemovingCredential={setRemovingCredential}
                handleToggleSetupRequired={handleToggleSetupRequired}
                requestSetupMutation={requestSetupMutation}
                cancelSetupMutation={cancelSetupMutation}
              />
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
