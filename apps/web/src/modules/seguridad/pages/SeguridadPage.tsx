import {
  FolderTree,
  RefreshCw,
  Shield,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store";
import { GruposTab } from "../components/GruposTab";
import { ReconciliacionTab } from "../components/ReconciliacionTab";
import { RolesTab } from "../components/RolesTab";
import { UsuariosTab } from "../components/UsuariosTab";
import { useMiAccesoQuery } from "../hooks/useAcceso";
import { useGruposQuery } from "../hooks/useGrupos";
import { useRolesQuery } from "../hooks/useRoles";
import { useUsuariosQuery } from "../hooks/useUsuarios";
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
    <PageContainer className="space-y-3 sm:space-y-4">
      <PageHeader
        title="Seguridad"
        description="Usuarios, roles, grupos organizacionales y sincronización con Alfresco."
      />

      {miAccesoQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-9 w-full max-w-md rounded-lg" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card className="gap-0 border-border/80 py-0">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="size-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Acceso restringido
              </p>
              <p className="text-xs text-muted-foreground">
                Solo cuentas administradoras pueden gestionar usuarios, roles y
                grupos en Keycloak.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as SeguridadTabValue)}
          className="space-y-3"
        >
          <div className="overflow-x-auto">
            <TabsList className="h-9 gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="usuarios" className="gap-1.5 px-3 text-xs">
                <Users className="size-3.5" />
                <span>Usuarios</span>
                {typeof totalUsuarios === "number" && (
                  <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                    {totalUsuarios}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="roles" className="gap-1.5 px-3 text-xs">
                <Shield className="size-3.5" />
                <span>Roles</span>
                {!rolesQuery.isLoading && (
                  <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                    {availableRoles.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="grupos" className="gap-1.5 px-3 text-xs">
                <FolderTree className="size-3.5" />
                <span>Grupos</span>
                {!gruposQuery.isLoading && (
                  <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                    {flatGruposCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger
                value="reconciliacion"
                className="gap-1.5 px-3 text-xs"
              >
                <RefreshCw className="size-3.5" />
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
      )}
    </PageContainer>
  );
}
