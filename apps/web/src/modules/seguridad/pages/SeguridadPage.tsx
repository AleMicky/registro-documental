import {
  FolderTree,
  RefreshCw,
  Shield,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { GruposTab } from "../components/GruposTab";
import { ReconciliacionTab } from "../components/ReconciliacionTab";
import { RolesTab } from "../components/RolesTab";
import { UsuariosTab } from "../components/UsuariosTab";
import {
  useGruposQuery,
  useMiAccesoQuery,
  useRolesQuery,
  useUsuariosQuery,
} from "../hooks/useSeguridad";
import { flattenGrupos } from "../utils/grupos.util";

type SeguridadTabValue = "usuarios" | "roles" | "grupos" | "reconciliacion";

export function SeguridadPage() {
  const authUser = useAuthStore((state) => state.user);
  const [activeTab, setActiveTab] = useState<SeguridadTabValue>("usuarios");

  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const usuariosSummaryQuery = useUsuariosQuery(
    { page: 1, limit: 15, search: undefined, enabled: undefined },
    canManageSecurity,
  );
  const rolesQuery = useRolesQuery({ includeSystem: false }, canManageSecurity);
  const gruposQuery = useGruposQuery({}, canManageSecurity);

  const availableRoles = rolesQuery.data ?? [];
  const availableGrupos = useMemo(
    () => gruposQuery.data ?? [],
    [gruposQuery.data],
  );
  const flatGruposCount = useMemo(
    () => flattenGrupos(availableGrupos).length,
    [availableGrupos],
  );
  const totalUsuarios = usuariosSummaryQuery.data?.meta.total;

  return (
    <PageContainer>
      <PageHeader
        title="Seguridad y Accesos"
        description="Gestión centralizada de usuarios, roles, grupos organizacionales y sincronización con Alfresco."
      />

      {miAccesoQuery.isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={idx} className="border-border/80">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="size-8 rounded-lg" />
                </CardHeader>
                <CardContent className="space-y-1.5">
                  <Skeleton className="h-7 w-14" />
                  <Skeleton className="h-3 w-36" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Skeleton className="h-10 w-full max-w-md rounded-lg" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card className="border-border/80">
          <CardContent className="flex items-start gap-4 py-6">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Acceso restringido
              </p>
              <p className="text-sm text-muted-foreground">
                Solo cuentas administradoras pueden gestionar usuarios, roles y
                grupos en Keycloak.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Resumen operativo */}
          <div className="grid gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setActiveTab("usuarios")}
              className="text-left focus-visible:outline-none"
            >
              <Card
                className={cn(
                  "border-border/80 transition-all hover:border-primary/40 hover:shadow-sm",
                  activeTab === "usuarios" &&
                    "border-primary/50 ring-1 ring-primary/15",
                )}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    Usuarios registrados
                  </CardTitle>
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Users className="size-4" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  {usuariosSummaryQuery.isLoading ? (
                    <Skeleton className="h-7 w-14" />
                  ) : (
                    <div className="text-2xl font-bold tracking-tight tabular-nums">
                      {totalUsuarios ?? 0}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Cuentas institucionales activas e inactivas
                  </p>
                </CardContent>
              </Card>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("roles")}
              className="text-left focus-visible:outline-none"
            >
              <Card
                className={cn(
                  "border-border/80 transition-all hover:border-primary/40 hover:shadow-sm",
                  activeTab === "roles" &&
                    "border-primary/50 ring-1 ring-primary/15",
                )}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    Roles del realm
                  </CardTitle>
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <Shield className="size-4" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  {rolesQuery.isLoading ? (
                    <Skeleton className="h-7 w-14" />
                  ) : (
                    <div className="text-2xl font-bold tracking-tight tabular-nums">
                      {availableRoles.length}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Perfiles de permisos configurados
                  </p>
                </CardContent>
              </Card>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("grupos")}
              className="text-left focus-visible:outline-none"
            >
              <Card
                className={cn(
                  "border-border/80 transition-all hover:border-primary/40 hover:shadow-sm",
                  activeTab === "grupos" &&
                    "border-primary/50 ring-1 ring-primary/15",
                )}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    Grupos organizacionales
                  </CardTitle>
                  <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
                    <FolderTree className="size-4" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  {gruposQuery.isLoading ? (
                    <Skeleton className="h-7 w-14" />
                  ) : (
                    <div className="text-2xl font-bold tracking-tight tabular-nums">
                      {flatGruposCount}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Unidades y subgrupos sincronizados
                  </p>
                </CardContent>
              </Card>
            </button>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as SeguridadTabValue)}
            className="space-y-4"
          >
            <div className="overflow-x-auto pb-0.5">
              <TabsList className="h-10 gap-1 rounded-lg bg-muted/70 p-1">
                <TabsTrigger value="usuarios" className="gap-2 px-3.5">
                  <Users className="size-4" />
                  <span>Usuarios</span>
                  {typeof totalUsuarios === "number" && (
                    <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {totalUsuarios}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="roles" className="gap-2 px-3.5">
                  <Shield className="size-4" />
                  <span>Roles</span>
                  {!rolesQuery.isLoading && (
                    <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {availableRoles.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="grupos" className="gap-2 px-3.5">
                  <FolderTree className="size-4" />
                  <span>Grupos</span>
                  {!gruposQuery.isLoading && (
                    <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {flatGruposCount}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="reconciliacion" className="gap-2 px-3.5">
                  <RefreshCw className="size-4" />
                  <span>Sincronización</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="usuarios">
              <UsuariosTab
                currentUserId={
                  miAccesoQuery.data?.user.sub ?? authUser?.id ?? ""
                }
                availableRoles={availableRoles}
                availableGrupos={availableGrupos}
              />
            </TabsContent>

            <TabsContent value="roles">
              <RolesTab />
            </TabsContent>

            <TabsContent value="grupos">
              <GruposTab availableRoles={availableRoles} />
            </TabsContent>

            <TabsContent value="reconciliacion">
              <ReconciliacionTab />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </PageContainer>
  );
}
