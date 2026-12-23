import { Info, Loader2, Plus, User, Users } from "lucide-react";
import { Controller } from "react-hook-form";
import { DataTable, ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  type SitioMiembrosPanelProps,
  SITE_ROLE_META,
  SITE_ROLE_OPTIONS,
} from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosPanel.shared";
import { useSitioMiembrosPanelState } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelState";
import { useSitioMiembrosPanelActions } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelActions";
import { useSitioMiembrosPanelEffects } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelEffects";
import { SitioMiembrosSelect } from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosSelect";

export function SitioMiembrosPanel({
  sitio,
  autoridades,
}: SitioMiembrosPanelProps) {
  const m0 = useSitioMiembrosPanelState({ sitio, autoridades });
  const m1 = useSitioMiembrosPanelActions(m0);
  const m2 = useSitioMiembrosPanelEffects(m0);
  const {
    feedbackError,
    groupForm,
    userForm,
    watchedGroupRole,
    watchedUserRole,
    detalleQuery,
    addGroupMutation,
    addUserMutation,
    groupMembers,
    personMembers,
    availableGroups,
    availableUsers,
    isBusy,
    totalMembers,
    handleAddGroup,
    handleAddUser,
  } = m0;
  const { groupColumns } = m1;
  const { personColumns } = m2;

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">
              Miembros y acceso al sitio
            </CardTitle>
            {!detalleQuery.isLoading && (
              <Badge
                variant="secondary"
                className="h-5 rounded-full px-2 text-[10px] font-medium tabular-nums"
              >
                {totalMembers} asignado{totalMembers === 1 ? "" : "s"}
              </Badge>
            )}
          </div>
        </div>
        <CardDescription className="text-xs">
          Recomendado: asigna grupos organizacionales para controlar el acceso
          por área de forma centralizada.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 p-4 sm:p-5">
        {feedbackError && <ErrorAlert message={feedbackError} />}

        {detalleQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-64 rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          </div>
        ) : detalleQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
        ) : (
          <Tabs defaultValue="grupos" className="space-y-3">
            <TabsList className="h-8 gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="grupos" className="gap-1.5 px-3 text-xs">
                <Users className="size-3.5" />
                <span>Grupos</span>
                <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {groupMembers.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="gap-1.5 px-3 text-xs">
                <User className="size-3.5" />
                <span>Usuarios directos</span>
                <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {personMembers.length}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* Pestaña Grupos */}
            <TabsContent value="grupos" className="mt-0 space-y-3">
              <form
                onSubmit={groupForm.handleSubmit(handleAddGroup)}
                className="space-y-2.5 rounded-lg border border-border/75 bg-muted/25 p-3.5"
                noValidate
              >
                <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="space-y-1.5 sm:col-span-6">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Grupo organizacional
                    </Label>
                    <Controller
                      control={groupForm.control}
                      name="groupId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy || availableGroups.length === 0}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                            <SelectValue
                              placeholder={
                                availableGroups.length === 0
                                  ? "Todos los grupos ya están asignados"
                                  : "Elegir grupo..."
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {availableGroups.map((group) => (
                              <SelectItem key={group.id} value={group.id}>
                                {group.displayName} ({group.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-3">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Rol en el sitio
                    </Label>
                    <Controller
                      control={groupForm.control}
                      name="role"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isBusy}
                        >
                          <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SITE_ROLE_OPTIONS.map((role) => (
                              <SelectItem key={role} value={role}>
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "size-1.5 rounded-full",
                                      SITE_ROLE_META[role].dotClass,
                                    )}
                                  />
                                  {SITE_ROLE_META[role].short}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Button
                      type="submit"
                      size="sm"
                      className="h-9 w-full gap-1.5"
                      disabled={isBusy || availableGroups.length === 0}
                    >
                      {addGroupMutation.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                      Agregar grupo
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                  <span>
                    <strong className="font-medium text-foreground">
                      {SITE_ROLE_META[watchedGroupRole]?.short ??
                        watchedGroupRole}
                      :
                    </strong>{" "}
                    {SITE_ROLE_META[watchedGroupRole]?.help}
                  </span>
                </div>

                {(groupForm.formState.errors.groupId?.message ||
                  groupForm.formState.errors.role?.message) && (
                  <p className="text-xs text-destructive">
                    {groupForm.formState.errors.groupId?.message ??
                      groupForm.formState.errors.role?.message}
                  </p>
                )}
              </form>

              <DataTable
                columns={groupColumns}
                data={groupMembers}
                getRowId={(member) => member.id}
                showColumnToggle={false}
                searchable={groupMembers.length > 5}
                searchPlaceholder="Filtrar grupos..."
                emptyState={
                  <div className="rounded-lg border border-dashed border-border/80 bg-muted/15 px-4 py-7 text-center">
                    <p className="text-xs font-medium text-foreground">
                      Sin grupos asignados
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Agrega un grupo organizacional arriba para habilitar el
                      acceso del equipo.
                    </p>
                  </div>
                }
              />
            </TabsContent>

            {/* Pestaña Usuarios directos */}
            <TabsContent value="usuarios" className="mt-0 space-y-3">
              <SitioMiembrosSelect
                userForm={userForm}
                handleAddUser={handleAddUser}
                isBusy={isBusy}
                availableUsers={availableUsers}
                addUserMutation={addUserMutation}
                watchedUserRole={watchedUserRole}
              />

              <DataTable
                columns={personColumns}
                data={personMembers}
                getRowId={(member) => member.id}
                showColumnToggle={false}
                searchable={personMembers.length > 5}
                searchPlaceholder="Filtrar usuarios..."
                emptyState={
                  <div className="rounded-lg border border-dashed border-border/80 bg-muted/15 px-4 py-7 text-center">
                    <p className="text-xs font-medium text-foreground">
                      Sin usuarios directos asignados
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Para excepciones puntuales, asigna un usuario arriba.
                    </p>
                  </div>
                }
              />
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
