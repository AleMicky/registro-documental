import {
  FolderTree,
  Loader2,
  RefreshCw,
  Shield,
  ShieldAlert,
  Users,
} from "lucide-react";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store";
import { GruposTab } from "../components/GruposTab";
import { KeycloakStatusBadge } from "../components/KeycloakStatusBadge";
import { ReconciliacionTab } from "../components/ReconciliacionTab";
import { RolesTab } from "../components/RolesTab";
import { UsuariosTab } from "../components/UsuariosTab";
import {
  useGruposQuery,
  useMiAccesoQuery,
  useRolesQuery,
} from "../hooks/useSeguridad";

export function SeguridadPage() {
  const authUser = useAuthStore((state) => state.user);
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const rolesQuery = useRolesQuery({ includeSystem: false }, canManageSecurity);
  const gruposQuery = useGruposQuery({}, canManageSecurity);

  const availableRoles = rolesQuery.data ?? [];
  const availableGrupos = gruposQuery.data ?? [];

  return (
    <PageContainer>
      <PageHeader
        title="Seguridad"
        description="Administración de usuarios, roles y grupos integrados con Keycloak."
        badge={<KeycloakStatusBadge enabled={canManageSecurity} />}
      />

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de seguridad...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Acceso restringido</p>
              <p className="text-sm text-muted-foreground">
                Solo cuentas administradoras pueden gestionar usuarios, roles y
                grupos en Keycloak.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="usuarios" className="space-y-4">
          <TabsList>
            <TabsTrigger value="usuarios">
              <Users className="size-4" />
              Usuarios
            </TabsTrigger>
            <TabsTrigger value="roles">
              <Shield className="size-4" />
              Roles
            </TabsTrigger>
            <TabsTrigger value="grupos">
              <FolderTree className="size-4" />
              Grupos
            </TabsTrigger>
            <TabsTrigger value="reconciliacion">
              <RefreshCw className="size-4" />
              Sincronización
            </TabsTrigger>
          </TabsList>

          <TabsContent value="usuarios">
            <UsuariosTab
              currentUserId={miAccesoQuery.data?.user.sub ?? authUser?.id ?? ""}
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
