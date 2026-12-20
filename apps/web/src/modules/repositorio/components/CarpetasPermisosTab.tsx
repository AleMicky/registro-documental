import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderLock,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Loader2,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ConfirmDialog, EmptyState, ErrorAlert } from "@/components/common";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  useCreateRepoFolderMutation,
  useDeleteRepoFolderMutation,
  useNodePermissionsQuery,
  useRepoChildrenQuery,
  useSitiosQuery,
  useUpdateNodePermissionsMutation,
  useUpdateRepoFolderMutation,
} from "../hooks/useRepositorio";
import {
  type AddNodePermissionRuleFormValues,
  addNodePermissionRuleSchema,
  updateNodePermissionsSchema,
} from "../schemas/repositorio.schema";
import {
  type AlfrescoNodeRole,
  NODE_ROLE_LABELS,
  type NodePermissionEntry,
  type RepositorioAutoridadesResponse,
} from "../types/repositorio.types";
import { FolderFormDialog } from "./FolderFormDialog";

interface SelectedRepoFolder {
  nodeId: string;
  name: string;
  label: string;
  canRenameOrDelete: boolean;
}

interface CarpetasPermisosTabProps {
  autoridades: RepositorioAutoridadesResponse | undefined;
  initialFolder?: SelectedRepoFolder | null;
}

const NODE_ROLE_OPTIONS: AlfrescoNodeRole[] = [
  "Coordinator",
  "Collaborator",
  "Contributor",
  "Editor",
  "Consumer",
];

interface AdminFolderNodeProps {
  nodeId: string;
  name: string;
  label: string;
  depth: number;
  canRenameOrDelete: boolean;
  icon?: "site" | "root" | "folder";
  selectedNodeId: string | null;
  onSelect: (folder: SelectedRepoFolder) => void;
}

function AdminFolderTreeNode({
  nodeId,
  name,
  label,
  depth,
  canRenameOrDelete,
  icon = "folder",
  selectedNodeId,
  onSelect,
}: AdminFolderNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const childrenQuery = useRepoChildrenQuery(nodeId, expanded, true);
  const isSelected = selectedNodeId === nodeId;
  const subfolders = childrenQuery.data?.items ?? [];

  const renderIcon = () => {
    if (icon === "site") {
      return <Building2 className="size-4 shrink-0 text-primary" />;
    }
    if (icon === "root") {
      return <HardDrive className="size-4 shrink-0 text-muted-foreground" />;
    }
    return isSelected || expanded ? (
      <FolderOpen className="size-4 shrink-0 text-amber-500" />
    ) : (
      <Folder className="size-4 shrink-0 text-amber-500" />
    );
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-md py-1.5 pr-2 text-sm transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <button
          type="button"
          className="flex size-5 shrink-0 items-center justify-center rounded hover:bg-muted"
          aria-label={expanded ? "Contraer" : "Expandir"}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
        >
          {expanded ? (
            childrenQuery.isLoading ? (
              <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3.5 text-muted-foreground" />
            )
          ) : (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          onClick={() =>
            onSelect({
              nodeId,
              name,
              label,
              canRenameOrDelete,
            })
          }
        >
          {renderIcon()}
          <span className="truncate">{label}</span>
        </button>
      </div>

      {expanded && (
        <div>
          {childrenQuery.isError ? (
            <p
              className="py-1 text-xs text-destructive"
              style={{ paddingLeft: `${(depth + 1) * 14 + 28}px` }}
            >
              {getApiErrorMessage(childrenQuery.error)}
            </p>
          ) : subfolders.length === 0 && !childrenQuery.isLoading ? (
            <p
              className="py-1 text-xs text-muted-foreground"
              style={{ paddingLeft: `${(depth + 1) * 14 + 28}px` }}
            >
              Sin subcarpetas
            </p>
          ) : (
            subfolders.map((child) => (
              <AdminFolderTreeNode
                key={child.id}
                nodeId={child.id}
                name={child.name}
                label={child.name}
                depth={depth + 1}
                canRenameOrDelete={true}
                selectedNodeId={selectedNodeId}
                onSelect={onSelect}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface PermissionsDraft {
  nodeId: string;
  isInheritanceEnabled: boolean;
  locallySet: NodePermissionEntry[];
}

export function CarpetasPermisosTab({
  autoridades,
  initialFolder = null,
}: CarpetasPermisosTabProps) {
  const [manualSelection, setManualSelection] = useState<{
    sourceInitialId: string | null;
    folder: SelectedRepoFolder | null;
  } | null>(null);

  const selectedFolder =
    manualSelection &&
    manualSelection.sourceInitialId === (initialFolder?.nodeId ?? null)
      ? manualSelection.folder
      : initialFolder;

  const selectFolder = (folder: SelectedRepoFolder | null) => {
    setManualSelection({
      sourceInitialId: initialFolder?.nodeId ?? null,
      folder,
    });
    setDraft(null);
  };

  const [draft, setDraft] = useState<PermissionsDraft | null>(null);

  const ruleForm = useForm<AddNodePermissionRuleFormValues>({
    resolver: zodResolver(addNodePermissionRuleSchema),
    defaultValues: {
      authorityKind: "group",
      authorityId: "",
      name: "Collaborator",
      accessStatus: "ALLOWED",
    },
  });

  const watchedAuthorityKind = useWatch({
    control: ruleForm.control,
    name: "authorityKind",
  });

  const [folderDialogMode, setFolderDialogMode] = useState<
    "create" | "edit" | null
  >(null);
  const [folderFormError, setFolderFormError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const sitiosQuery = useSitiosQuery();
  const permissionsQuery = useNodePermissionsQuery(
    selectedFolder?.nodeId ?? null,
  );

  const createFolderMutation = useCreateRepoFolderMutation();
  const updateFolderMutation = useUpdateRepoFolderMutation();
  const deleteFolderMutation = useDeleteRepoFolderMutation();
  const updatePermissionsMutation = useUpdateNodePermissionsMutation();

  const activeDraft =
    draft && selectedFolder && draft.nodeId === selectedFolder.nodeId
      ? draft
      : null;

  const inheritanceEnabled =
    activeDraft?.isInheritanceEnabled ??
    permissionsQuery.data?.isInheritanceEnabled ??
    true;
  const localEntries =
    activeDraft?.locallySet ?? permissionsQuery.data?.locallySet ?? [];
  const isDirty = activeDraft !== null;

  const updateDraft = (
    updater: (current: {
      isInheritanceEnabled: boolean;
      locallySet: NodePermissionEntry[];
    }) => {
      isInheritanceEnabled: boolean;
      locallySet: NodePermissionEntry[];
    },
  ) => {
    if (!selectedFolder) return;
    const base = activeDraft ?? {
      isInheritanceEnabled:
        permissionsQuery.data?.isInheritanceEnabled ?? true,
      locallySet: permissionsQuery.data?.locallySet ?? [],
    };
    const next = updater(base);
    setDraft({
      nodeId: selectedFolder.nodeId,
      isInheritanceEnabled: next.isInheritanceEnabled,
      locallySet: next.locallySet,
    });
  };

  const sitiosWithDocLib = useMemo(
    () => (sitiosQuery.data?.items ?? []).filter((s) => Boolean(s.documentLibraryId)),
    [sitiosQuery.data?.items],
  );

  const authorityLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of autoridades?.groups ?? []) {
      map.set(g.id, `${g.displayName} (${g.id})`);
    }
    for (const u of autoridades?.users ?? []) {
      map.set(u.id, `${u.displayName || u.id} (@${u.id})`);
    }
    return map;
  }, [autoridades]);

  const handleAddLocalPermission = (values: AddNodePermissionRuleFormValues) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const exists = localEntries.some(
      (item) =>
        item.authorityId === values.authorityId &&
        item.name === values.name &&
        item.accessStatus === values.accessStatus,
    );
    if (exists) {
      ruleForm.setError("authorityId", {
        type: "manual",
        message: "Esa regla de permiso ya existe en la lista local.",
      });
      return;
    }

    updateDraft((current) => ({
      ...current,
      locallySet: [
        ...current.locallySet,
        {
          authorityId: values.authorityId,
          name: values.name,
          accessStatus: values.accessStatus,
        },
      ],
    }));
    ruleForm.reset({
      authorityKind: values.authorityKind,
      authorityId: "",
      name: values.name,
      accessStatus: values.accessStatus,
    });
  };

  const handleRemoveLocalPermission = (index: number) => {
    updateDraft((current) => ({
      ...current,
      locallySet: current.locallySet.filter((_, idx) => idx !== index),
    }));
  };

  const handleSavePermissions = () => {
    if (!selectedFolder) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const parsed = updateNodePermissionsSchema.safeParse({
      isInheritanceEnabled: inheritanceEnabled,
      locallySet: localEntries,
    });

    if (!parsed.success) {
      setFeedbackError(
        parsed.error.issues[0]?.message ??
          "Revise las reglas de permisos antes de guardar.",
      );
      return;
    }

    updatePermissionsMutation.mutate(
      {
        nodeId: selectedFolder.nodeId,
        payload: parsed.data,
      },
      {
        onSuccess: () => {
          setDraft(null);
          setFeedbackSuccess(
            "Permisos ACL guardados correctamente en Alfresco.",
          );
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Árbol de carpetas */}
      <Card className="lg:col-span-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Estructura del repositorio</CardTitle>
          <CardDescription>
            Selecciona un sitio o carpeta para crear subcarpetas y administrar sus
            permisos ACL.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-h-[640px] space-y-1 overflow-y-auto pt-0">
          {sitiosQuery.isLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Cargando espacios...
            </div>
          ) : sitiosQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
          ) : (
            <>
              <div className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Sitios (Bibliotecas)
              </div>
              {sitiosWithDocLib.length === 0 ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  No hay sitios con biblioteca de documentos.
                </p>
              ) : (
                sitiosWithDocLib.map((site) => (
                  <AdminFolderTreeNode
                    key={site.id}
                    nodeId={site.documentLibraryId!}
                    name="documentLibrary"
                    label={site.title}
                    depth={0}
                    canRenameOrDelete={false}
                    icon="site"
                    selectedNodeId={selectedFolder?.nodeId ?? null}
                    onSelect={(folder) => {
                      setFeedbackSuccess(null);
                      setFeedbackError(null);
                      selectFolder(folder);
                    }}
                  />
                ))
              )}

              <div className="mt-4 border-t px-2 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Raíz del Repositorio
              </div>
              <AdminFolderTreeNode
                nodeId="root"
                name="Company Home"
                label="Company Home (-root-)"
                depth={0}
                canRenameOrDelete={false}
                icon="root"
                selectedNodeId={selectedFolder?.nodeId ?? null}
                onSelect={(folder) => {
                  setFeedbackSuccess(null);
                  setFeedbackError(null);
                  selectFolder(folder);
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Panel de Permisos ACL */}
      <div className="space-y-4 lg:col-span-8">
        {!selectedFolder ? (
          <Card>
            <CardContent className="py-12">
              <EmptyState
                icon={<FolderLock className="size-10" />}
                title="Selecciona una carpeta"
                description="Elige una biblioteca de sitio o subcarpeta en el árbol izquierdo para inspeccionar su herencia y editar sus permisos."
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {feedbackError && <ErrorAlert message={feedbackError} />}
            {feedbackSuccess && (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
                {feedbackSuccess}
              </div>
            )}

            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldCheck className="size-4 text-primary" />
                      <span className="truncate">
                        {permissionsQuery.data?.name ?? selectedFolder.label}
                      </span>
                    </CardTitle>
                    <CardDescription className="truncate font-mono text-xs">
                      {permissionsQuery.data?.path ?? selectedFolder.nodeId}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setFolderFormError(null);
                        setFolderDialogMode("create");
                      }}
                    >
                      <FolderPlus className="mr-1.5 size-4" />
                      Nueva subcarpeta
                    </Button>
                    {selectedFolder.canRenameOrDelete && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setFolderFormError(null);
                            setFolderDialogMode("edit");
                          }}
                        >
                          <Pencil className="mr-1.5 size-4" />
                          Renombrar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setConfirmDeleteOpen(true)}
                        >
                          <Trash2 className="mr-1.5 size-4" />
                          Eliminar
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {permissionsQuery.isLoading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Consultando ACL en Alfresco...
                  </div>
                ) : permissionsQuery.isError ? (
                  <ErrorAlert
                    message={getApiErrorMessage(permissionsQuery.error)}
                  />
                ) : (
                  <>
                    {/* Herencia */}
                    <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Label
                            htmlFor="acl-inheritance-switch"
                            className="text-sm font-medium"
                          >
                            Heredar permisos de la carpeta padre
                          </Label>
                          <Badge
                            variant={inheritanceEnabled ? "secondary" : "destructive"}
                          >
                            {inheritanceEnabled
                              ? "Herencia activa"
                              : "Herencia rota"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {inheritanceEnabled
                            ? "Esta carpeta recibe los permisos del sitio o carpeta superior además de los permisos locales."
                            : "Los permisos del padre están ignorados. Solo aplican las reglas locales y administradores del repositorio."}
                        </p>
                      </div>
                      <Switch
                        id="acl-inheritance-switch"
                        checked={inheritanceEnabled}
                        onCheckedChange={(checked) => {
                          updateDraft((current) => ({
                            ...current,
                            isInheritanceEnabled: checked,
                          }));
                        }}
                      />
                    </div>

                    {!inheritanceEnabled && localEntries.length === 0 && (
                      <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <span>
                          Has desactivado la herencia sin permisos locales. Solo
                          los administradores podrán acceder a esta carpeta hasta
                          que agregues al menos un grupo o usuario.
                        </span>
                      </div>
                    )}

                    {/* Agregar regla local */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">
                          Permisos locales ({localEntries.length})
                        </h4>
                        <Button
                          size="sm"
                          onClick={handleSavePermissions}
                          disabled={
                            !isDirty || updatePermissionsMutation.isPending
                          }
                        >
                          {updatePermissionsMutation.isPending ? (
                            <Loader2 className="mr-1.5 size-4 animate-spin" />
                          ) : (
                            <Save className="mr-1.5 size-4" />
                          )}
                          Guardar permisos
                        </Button>
                      </div>

                      <form
                        onSubmit={ruleForm.handleSubmit(
                          handleAddLocalPermission,
                        )}
                        className="space-y-1.5 rounded-lg border bg-muted/20 p-3"
                        noValidate
                      >
                        <div className="grid gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-2">
                            <Controller
                              control={ruleForm.control}
                              name="authorityKind"
                              render={({ field }) => (
                                <Select
                                  value={field.value}
                                  onValueChange={(v) => {
                                    field.onChange(v);
                                    ruleForm.setValue("authorityId", "");
                                    ruleForm.clearErrors("authorityId");
                                  }}
                                >
                                  <SelectTrigger className="w-full min-w-0">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="group">Grupo</SelectItem>
                                    <SelectItem value="user">Usuario</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>

                          <div className="sm:col-span-4">
                            <Controller
                              control={ruleForm.control}
                              name="authorityId"
                              render={({ field }) => (
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger className="w-full min-w-0">
                                    <SelectValue
                                      placeholder={
                                        watchedAuthorityKind === "group"
                                          ? "Seleccionar grupo..."
                                          : "Seleccionar usuario..."
                                      }
                                    />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {watchedAuthorityKind === "group"
                                      ? (autoridades?.groups ?? []).map((g) => (
                                          <SelectItem key={g.id} value={g.id}>
                                            {g.displayName} ({g.id})
                                          </SelectItem>
                                        ))
                                      : (autoridades?.users ?? []).map((u) => (
                                          <SelectItem key={u.id} value={u.id}>
                                            {u.displayName || u.id} (@{u.id})
                                          </SelectItem>
                                        ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <Controller
                              control={ruleForm.control}
                              name="name"
                              render={({ field }) => (
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger className="w-full min-w-0">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {NODE_ROLE_OPTIONS.map((role) => (
                                      <SelectItem key={role} value={role}>
                                        {NODE_ROLE_LABELS[role]}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <Controller
                              control={ruleForm.control}
                              name="accessStatus"
                              render={({ field }) => (
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger className="w-full min-w-0">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="ALLOWED">
                                      Permitir
                                    </SelectItem>
                                    <SelectItem value="DENIED">
                                      Denegar
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>

                          <div className="sm:col-span-1">
                            <Button
                              type="submit"
                              className="w-full"
                              aria-label="Agregar regla local"
                            >
                              <Plus className="size-4" />
                            </Button>
                          </div>
                        </div>

                        {(ruleForm.formState.errors.authorityId?.message ||
                          ruleForm.formState.errors.name?.message ||
                          ruleForm.formState.errors.accessStatus?.message) && (
                          <p className="text-xs text-destructive">
                            {ruleForm.formState.errors.authorityId?.message ??
                              ruleForm.formState.errors.name?.message ??
                              ruleForm.formState.errors.accessStatus?.message}
                          </p>
                        )}
                      </form>

                      {localEntries.length === 0 ? (
                        <p className="py-3 text-center text-xs text-muted-foreground">
                          No hay permisos definidos localmente en esta carpeta.
                        </p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Autoridad (Grupo / Usuario)</TableHead>
                              <TableHead>Rol</TableHead>
                              <TableHead>Acceso</TableHead>
                              <TableHead className="w-14 text-right">
                                Quitar
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {localEntries.map((entry, idx) => (
                              <TableRow
                                key={`${entry.authorityId}-${entry.name}-${entry.accessStatus}-${idx}`}
                              >
                                <TableCell className="text-sm font-medium">
                                  {authorityLabels.get(entry.authorityId) ??
                                    entry.authorityId}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {NODE_ROLE_LABELS[entry.name] ?? entry.name}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={
                                      entry.accessStatus === "ALLOWED"
                                        ? "secondary"
                                        : "destructive"
                                    }
                                  >
                                    {entry.accessStatus === "ALLOWED"
                                      ? "PERMITIDO"
                                      : "DENEGADO"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() =>
                                      handleRemoveLocalPermission(idx)
                                    }
                                    aria-label="Quitar regla"
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </div>

                    {/* Permisos heredados */}
                    <div className="space-y-2 border-t pt-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-muted-foreground">
                          Permisos heredados (
                          {permissionsQuery.data?.inherited.length ?? 0})
                        </h4>
                        {!inheritanceEnabled && (
                          <span className="text-xs text-muted-foreground">
                            Inactivos por herencia deshabilitada
                          </span>
                        )}
                      </div>

                      {(permissionsQuery.data?.inherited.length ?? 0) === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Sin permisos heredados.
                        </p>
                      ) : (
                        <div
                          className={cn(
                            !inheritanceEnabled && "opacity-50 line-through",
                          )}
                        >
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Autoridad</TableHead>
                                <TableHead>Rol</TableHead>
                                <TableHead>Estado</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(permissionsQuery.data?.inherited ?? []).map(
                                (entry, idx) => (
                                  <TableRow
                                    key={`inh-${entry.authorityId}-${entry.name}-${idx}`}
                                  >
                                    <TableCell className="font-mono text-xs">
                                      {authorityLabels.get(entry.authorityId) ??
                                        entry.authorityId}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                      {NODE_ROLE_LABELS[entry.name] ??
                                        entry.name}
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="outline" className="text-[11px]">
                                        {entry.accessStatus}
                                      </Badge>
                                    </TableCell>
                                  </TableRow>
                                ),
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <FolderFormDialog
        open={folderDialogMode !== null}
        mode={folderDialogMode ?? "create"}
        parentLabel={selectedFolder?.label}
        initialName={
          folderDialogMode === "edit" ? (selectedFolder?.name ?? "") : ""
        }
        isSubmitting={
          createFolderMutation.isPending || updateFolderMutation.isPending
        }
        errorMessage={folderFormError}
        onClose={() => setFolderDialogMode(null)}
        onSubmit={(values) => {
          if (!selectedFolder) return;
          setFolderFormError(null);

          if (folderDialogMode === "create") {
            createFolderMutation.mutate(
              {
                parentId: selectedFolder.nodeId,
                ...values,
              },
              {
                onSuccess: (created) => {
                  setFolderDialogMode(null);
                  setFeedbackSuccess(
                    `Subcarpeta "${created.name}" creada correctamente.`,
                  );
                },
                onError: (err) => setFolderFormError(getApiErrorMessage(err)),
              },
            );
          } else {
            updateFolderMutation.mutate(
              {
                folderId: selectedFolder.nodeId,
                payload: values,
              },
              {
                onSuccess: (updated) => {
                  setFolderDialogMode(null);
                  selectFolder({
                    ...selectedFolder,
                    name: updated.name,
                    label: updated.name,
                  });
                  setFeedbackSuccess(
                    `Carpeta renombrada a "${updated.name}".`,
                  );
                },
                onError: (err) => setFolderFormError(getApiErrorMessage(err)),
              },
            );
          }
        }}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Eliminar carpeta en Alfresco"
        description={
          selectedFolder
            ? `¿Desea enviar la carpeta "${selectedFolder.name}" y todo su contenido a la papelera de Alfresco?`
            : ""
        }
        confirmLabel="Enviar a papelera"
        isLoading={deleteFolderMutation.isPending}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedFolder) return;
          deleteFolderMutation.mutate(
            { folderId: selectedFolder.nodeId, permanent: false },
            {
              onSuccess: () => {
                setConfirmDeleteOpen(false);
                setFeedbackSuccess(
                  `Carpeta "${selectedFolder.name}" enviada a la papelera.`,
                );
                selectFolder(null);
              },
              onError: (err) => {
                setConfirmDeleteOpen(false);
                setFeedbackError(getApiErrorMessage(err));
              },
            },
          );
        }}
      />
    </div>
  );
}
