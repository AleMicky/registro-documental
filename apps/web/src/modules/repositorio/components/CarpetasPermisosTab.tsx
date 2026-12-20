import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderKanban,
  FolderLock,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Info,
  Loader2,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  FormField,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
  useApplyPlantillaMutation,
  usePlantillasQuery,
} from "@/modules/catalogos";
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

interface PermissionsDraft {
  nodeId: string;
  isInheritanceEnabled: boolean;
  locallySet: NodePermissionEntry[];
}

const NODE_ROLE_META: Record<
  AlfrescoNodeRole,
  { short: string; help: string }
> = {
  Coordinator: {
    short: "Coordinador",
    help: "Control total: ver, subir, editar, borrar y cambiar permisos.",
  },
  Collaborator: {
    short: "Colaborador",
    help: "Puede ver, subir y editar cualquier archivo de la carpeta.",
  },
  Contributor: {
    short: "Contribuidor",
    help: "Puede ver y subir archivos nuevos (solo edita los suyos).",
  },
  Editor: {
    short: "Editor",
    help: "Puede ver y editar archivos existentes, sin crear nuevos.",
  },
  Consumer: {
    short: "Lector",
    help: "Solo lectura y descarga de documentos.",
  },
};

const EXTRA_ROLE_LABELS: Record<string, string> = {
  SiteManager: "Admin. de sitio",
  SiteCollaborator: "Colaborador de sitio",
  SiteContributor: "Contribuidor de sitio",
  SiteConsumer: "Lector de sitio",
  All: "Control total",
};

const NODE_ROLE_OPTIONS: AlfrescoNodeRole[] = [
  "Coordinator",
  "Collaborator",
  "Contributor",
  "Editor",
  "Consumer",
];

function formatRoleShort(role: string): string {
  if (role in NODE_ROLE_META) {
    return NODE_ROLE_META[role as AlfrescoNodeRole].short;
  }
  return EXTRA_ROLE_LABELS[role] ?? role;
}

function formatAuthorityReadable(
  authorityId: string,
  authorityMap: Map<string, { label: string; sub?: string; kind: "group" | "user" }>,
): { label: string; sub?: string; kind: "group" | "user" } {
  const known = authorityMap.get(authorityId);
  if (known) return known;

  const siteMatch = /^GROUP_site_(.+)_(SiteManager|SiteCollaborator|SiteContributor|SiteConsumer)$/.exec(
    authorityId,
  );
  if (siteMatch) {
    const [, siteSlug, siteRole] = siteMatch;
    return {
      label: `Sitio "${siteSlug}" · ${EXTRA_ROLE_LABELS[siteRole] ?? siteRole}`,
      sub: authorityId,
      kind: "group",
    };
  }

  if (authorityId === "GROUP_EVERYONE") {
    return {
      label: "Todos los usuarios",
      sub: "GROUP_EVERYONE",
      kind: "group",
    };
  }

  if (authorityId === "GROUP_ALFRESCO_ADMINISTRATORS") {
    return {
      label: "Administradores de Alfresco",
      sub: authorityId,
      kind: "group",
    };
  }

  if (authorityId.startsWith("GROUP_")) {
    return {
      label: authorityId.replace(/^GROUP_/, "").replace(/_/g, " "),
      sub: authorityId,
      kind: "group",
    };
  }

  return { label: authorityId, kind: "user" };
}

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
      return <Building2 className="size-3.5 shrink-0 text-primary" />;
    }
    if (icon === "root") {
      return <HardDrive className="size-3.5 shrink-0 text-muted-foreground" />;
    }
    return isSelected || expanded ? (
      <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
    ) : (
      <Folder className="size-3.5 shrink-0 text-amber-500" />
    );
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-md py-1 pr-2 text-xs transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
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
              <Loader2 className="size-3 animate-spin text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3 text-muted-foreground" />
            )
          ) : (
            <ChevronRight className="size-3 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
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
              className="py-1 text-[11px] text-destructive"
              style={{ paddingLeft: `${(depth + 1) * 12 + 24}px` }}
            >
              {getApiErrorMessage(childrenQuery.error)}
            </p>
          ) : subfolders.length === 0 && !childrenQuery.isLoading ? (
            <p
              className="py-0.5 text-[11px] text-muted-foreground"
              style={{ paddingLeft: `${(depth + 1) * 12 + 24}px` }}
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

  const [draft, setDraft] = useState<PermissionsDraft | null>(null);
  const [showInherited, setShowInherited] = useState(true);

  const selectFolder = (folder: SelectedRepoFolder | null) => {
    setManualSelection({
      sourceInitialId: initialFolder?.nodeId ?? null,
      folder,
    });
    setDraft(null);
  };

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
  const watchedRole = useWatch({
    control: ruleForm.control,
    name: "name",
  });

  const [folderDialogMode, setFolderDialogMode] = useState<
    "create" | "edit" | null
  >(null);
  const [folderFormError, setFolderFormError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [applyPlantillaOpen, setApplyPlantillaOpen] = useState(false);
  const [applyPlantillaError, setApplyPlantillaError] = useState<string | null>(
    null,
  );

  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const sitiosQuery = useSitiosQuery();
  const plantillasQuery = usePlantillasQuery(true, applyPlantillaOpen);
  const applyPlantillaMutation = useApplyPlantillaMutation();
  const applyForm = useForm<ApplyPlantillaFormValues>({
    resolver: zodResolver(applyPlantillaFormSchema),
    defaultValues: { plantillaId: "" },
  });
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
  const inheritedEntries = permissionsQuery.data?.inherited ?? [];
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
    () =>
      (sitiosQuery.data?.items ?? []).filter((s) =>
        Boolean(s.documentLibraryId),
      ),
    [sitiosQuery.data?.items],
  );

  const authorityMap = useMemo(() => {
    const map = new Map<
      string,
      { label: string; sub?: string; kind: "group" | "user" }
    >();
    for (const g of autoridades?.groups ?? []) {
      map.set(g.id, { label: g.displayName, sub: g.id, kind: "group" });
    }
    for (const u of autoridades?.users ?? []) {
      map.set(u.id, {
        label: u.displayName || u.id,
        sub: `@${u.id}`,
        kind: "user",
      });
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
        message: "Esa regla ya está en la lista de esta carpeta.",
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
          setFeedbackSuccess("Permisos guardados correctamente en Alfresco.");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
      {/* Columna izquierda: Árbol compacto */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b px-3 py-3">
          <CardTitle className="text-sm">1. Elige una carpeta</CardTitle>
          <CardDescription className="text-xs">
            Expande un sitio o la raíz para ver sus subcarpetas.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-h-[580px] space-y-0.5 overflow-y-auto p-2">
          {sitiosQuery.isLoading ? (
            <div className="flex items-center gap-2 px-2 py-4 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Cargando sitios...
            </div>
          ) : sitiosQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
          ) : (
            <>
              <div className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sitios
              </div>
              {sitiosWithDocLib.length === 0 ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  No hay sitios creados.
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

              <div className="mt-2 border-t px-2 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Repositorio raíz
              </div>
              <AdminFolderTreeNode
                nodeId="root"
                name="Company Home"
                label="Company Home"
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

      {/* Columna derecha: Panel compacto y guiado */}
      <div className="min-w-0 space-y-3">
        {!selectedFolder ? (
          <Card>
            <CardContent className="py-10">
              <EmptyState
                icon={<FolderLock className="size-9" />}
                title="Selecciona una carpeta a la izquierda"
                description="Al elegir un sitio o subcarpeta podrás crear subcarpetas, decidir si hereda permisos del padre y asignar acceso a grupos o usuarios."
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {feedbackError && <ErrorAlert message={feedbackError} />}
            {feedbackSuccess && (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                {feedbackSuccess}
              </div>
            )}

            {/* Barra superior de carpeta seleccionada */}
            <Card>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="size-4 shrink-0 text-amber-500" />
                    <h3 className="truncate text-sm font-semibold">
                      {permissionsQuery.data?.name ?? selectedFolder.label}
                    </h3>
                    <Badge
                      variant={inheritanceEnabled ? "secondary" : "destructive"}
                      className="shrink-0 text-[10px]"
                    >
                      {inheritanceEnabled
                        ? "Hereda del padre"
                        : "Acceso restringido"}
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {permissionsQuery.data?.path ?? selectedFolder.nodeId}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setFolderFormError(null);
                      setFolderDialogMode("create");
                    }}
                  >
                    <FolderPlus className="mr-1.5 size-3.5" />
                    Subcarpeta
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setApplyPlantillaError(null);
                      applyForm.reset({ plantillaId: "" });
                      setApplyPlantillaOpen(true);
                    }}
                  >
                    <FolderKanban className="mr-1.5 size-3.5" />
                    Aplicar plantilla
                  </Button>
                  {selectedFolder.canRenameOrDelete && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => {
                          setFolderFormError(null);
                          setFolderDialogMode("edit");
                        }}
                      >
                        <Pencil className="mr-1.5 size-3.5" />
                        Renombrar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs text-destructive hover:text-destructive"
                        onClick={() => setConfirmDeleteOpen(true)}
                      >
                        <Trash2 className="mr-1.5 size-3.5" />
                        Eliminar
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Barra de cambios pendientes (visible apenas haya cambios) */}
            {isDirty && (
              <div className="flex flex-col gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Tienes cambios sin guardar. Haz clic en{" "}
                    <strong>Guardar cambios</strong> para aplicarlos en
                    Alfresco.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setDraft(null);
                      setFeedbackError(null);
                    }}
                    disabled={updatePermissionsMutation.isPending}
                  >
                    <RotateCcw className="mr-1 size-3" />
                    Descartar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleSavePermissions}
                    disabled={updatePermissionsMutation.isPending}
                  >
                    {updatePermissionsMutation.isPending ? (
                      <Loader2 className="mr-1.5 size-3 animate-spin" />
                    ) : (
                      <Save className="mr-1.5 size-3" />
                    )}
                    Guardar cambios
                  </Button>
                </div>
              </div>
            )}

            {permissionsQuery.isLoading ? (
              <Card>
                <CardContent className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Consultando permisos en Alfresco...
                </CardContent>
              </Card>
            ) : permissionsQuery.isError ? (
              <ErrorAlert
                message={getApiErrorMessage(permissionsQuery.error)}
              />
            ) : (
              <>
                {/* Paso 2: Herencia */}
                <Card>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      {inheritanceEnabled ? (
                        <LockOpen className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Lock className="mt-0.5 size-4 shrink-0 text-destructive" />
                      )}
                      <div className="space-y-0.5">
                        <Label
                          htmlFor="acl-inheritance-switch"
                          className="cursor-pointer text-sm font-medium"
                        >
                          2. Herencia de permisos del padre
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {inheritanceEnabled
                            ? "Activada: los grupos y usuarios del sitio o carpeta superior también pueden entrar aquí."
                            : "Desactivada (carpeta privada): solo pueden entrar los grupos o usuarios listados abajo."}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="text-xs text-muted-foreground">
                        {inheritanceEnabled ? "Heredar" : "Restringida"}
                      </span>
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
                  </CardContent>

                  {!inheritanceEnabled && localEntries.length === 0 && (
                    <div className="border-t bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
                      Sin herencia y sin permisos locales, únicamente los
                      administradores tendrán acceso. Agrega al menos un grupo o
                      usuario abajo.
                    </div>
                  )}
                </Card>

                {/* Paso 3: Permisos locales */}
                <Card>
                  <CardHeader className="px-4 pb-3 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-sm">
                          3. Permisos específicos de esta carpeta (
                          {localEntries.length})
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Agrega permisos extra o restringe el acceso a grupos y
                          usuarios puntuales.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 px-4 pb-4 pt-0">
                    {/* Formulario compacto de 2 filas bien proporcionadas */}
                    <form
                      onSubmit={ruleForm.handleSubmit(handleAddLocalPermission)}
                      className="space-y-3 rounded-lg border bg-muted/25 p-3"
                      noValidate
                    >
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="space-y-1 sm:col-span-4">
                          <Label className="text-xs text-muted-foreground">
                            Asignar a
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="authorityKind"
                            render={({ field }) => (
                              <div className="grid grid-cols-2 rounded-md border bg-background p-0.5">
                                <button
                                  type="button"
                                  className={cn(
                                    "flex items-center justify-center gap-1 rounded px-2 py-1.5 text-xs font-medium transition-colors",
                                    field.value === "group"
                                      ? "bg-primary text-primary-foreground"
                                      : "text-muted-foreground hover:text-foreground",
                                  )}
                                  onClick={() => {
                                    field.onChange("group");
                                    ruleForm.setValue("authorityId", "");
                                    ruleForm.clearErrors("authorityId");
                                  }}
                                >
                                  <Users className="size-3.5" />
                                  Grupo
                                </button>
                                <button
                                  type="button"
                                  className={cn(
                                    "flex items-center justify-center gap-1 rounded px-2 py-1.5 text-xs font-medium transition-colors",
                                    field.value === "user"
                                      ? "bg-primary text-primary-foreground"
                                      : "text-muted-foreground hover:text-foreground",
                                  )}
                                  onClick={() => {
                                    field.onChange("user");
                                    ruleForm.setValue("authorityId", "");
                                    ruleForm.clearErrors("authorityId");
                                  }}
                                >
                                  <User className="size-3.5" />
                                  Usuario
                                </button>
                              </div>
                            )}
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-8">
                          <Label className="text-xs text-muted-foreground">
                            {watchedAuthorityKind === "group"
                              ? "Grupo organizacional"
                              : "Usuario de Alfresco"}
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="authorityId"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger className="h-9 w-full min-w-0">
                                  <SelectValue
                                    placeholder={
                                      watchedAuthorityKind === "group"
                                        ? "Elegir grupo..."
                                        : "Elegir usuario..."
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
                      </div>

                      <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                        <div className="space-y-1 sm:col-span-5">
                          <Label className="text-xs text-muted-foreground">
                            Nivel de permiso
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="name"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger className="h-9 w-full min-w-0">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {NODE_ROLE_OPTIONS.map((role) => (
                                    <SelectItem key={role} value={role}>
                                      {NODE_ROLE_META[role].short}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-4">
                          <Label className="text-xs text-muted-foreground">
                            Acción
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="accessStatus"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger className="h-9 w-full min-w-0">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="ALLOWED">
                                    Permitir acceso
                                  </SelectItem>
                                  <SelectItem value="DENIED">
                                    Denegar acceso
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <Button type="submit" size="sm" className="h-9 w-full">
                            <Plus className="mr-1.5 size-4" />
                            Agregar regla
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Info className="size-3.5 shrink-0" />
                        <span>
                          <strong>
                            {NODE_ROLE_META[watchedRole]?.short ?? watchedRole}:
                          </strong>{" "}
                          {NODE_ROLE_META[watchedRole]?.help}
                        </span>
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

                    {/* Tabla compacta de permisos locales */}
                    {localEntries.length === 0 ? (
                      <p className="py-2 text-center text-xs text-muted-foreground">
                        Sin reglas locales. Esta carpeta usa únicamente los
                        permisos heredados.
                      </p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-8 text-xs">
                              Grupo / Usuario
                            </TableHead>
                            <TableHead className="h-8 text-xs">
                              Permiso
                            </TableHead>
                            <TableHead className="h-8 text-xs">
                              Acceso
                            </TableHead>
                            <TableHead className="h-8 w-12 text-right text-xs">
                              Quitar
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {localEntries.map((entry, idx) => {
                            const info = formatAuthorityReadable(
                              entry.authorityId,
                              authorityMap,
                            );
                            return (
                              <TableRow
                                key={`${entry.authorityId}-${entry.name}-${entry.accessStatus}-${idx}`}
                              >
                                <TableCell className="py-2 whitespace-normal break-words">
                                  <div className="flex items-center gap-1.5 text-xs font-medium">
                                    {info.kind === "group" ? (
                                      <Users className="size-3.5 shrink-0 text-muted-foreground" />
                                    ) : (
                                      <User className="size-3.5 shrink-0 text-muted-foreground" />
                                    )}
                                    <span>{info.label}</span>
                                  </div>
                                  {info.sub && (
                                    <div className="pl-5 font-mono text-[10px] text-muted-foreground">
                                      {info.sub}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="py-2 text-xs">
                                  <Badge variant="outline" className="text-[11px]">
                                    {formatRoleShort(entry.name)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2">
                                  <Badge
                                    variant={
                                      entry.accessStatus === "ALLOWED"
                                        ? "secondary"
                                        : "destructive"
                                    }
                                    className="text-[10px]"
                                  >
                                    {entry.accessStatus === "ALLOWED"
                                      ? "Permitir"
                                      : "Denegar"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2 text-right">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-destructive hover:text-destructive"
                                    onClick={() =>
                                      handleRemoveLocalPermission(idx)
                                    }
                                    aria-label="Quitar regla"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>

                {/* Permisos heredados (bloque compacto colapsable) */}
                <Card>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    onClick={() => setShowInherited((prev) => !prev)}
                  >
                    <div className="flex items-center gap-2">
                      {showInherited ? (
                        <ChevronDown className="size-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="size-4 text-muted-foreground" />
                      )}
                      <span className="text-xs font-semibold">
                        Permisos heredados del sitio o padre (
                        {inheritedEntries.length})
                      </span>
                      {!inheritanceEnabled && (
                        <Badge variant="outline" className="text-[10px]">
                          Inactivos
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      Solo lectura
                    </span>
                  </button>

                  {showInherited && (
                    <CardContent className="border-t px-4 py-3">
                      {inheritedEntries.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Esta carpeta no hereda permisos externos.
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
                                <TableHead className="h-8 text-xs">
                                  Origen (Grupo / Usuario)
                                </TableHead>
                                <TableHead className="h-8 text-xs">
                                  Permiso
                                </TableHead>
                                <TableHead className="h-8 text-xs">
                                  Acceso
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {inheritedEntries.map((entry, idx) => {
                                const info = formatAuthorityReadable(
                                  entry.authorityId,
                                  authorityMap,
                                );
                                return (
                                  <TableRow
                                    key={`inh-${entry.authorityId}-${entry.name}-${idx}`}
                                  >
                                    <TableCell className="py-1.5 whitespace-normal break-words">
                                      <div className="text-xs font-medium">
                                        {info.label}
                                      </div>
                                      {info.sub && (
                                        <div className="font-mono text-[10px] text-muted-foreground">
                                          {info.sub}
                                        </div>
                                      )}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-xs">
                                      {formatRoleShort(entry.name)}
                                    </TableCell>
                                    <TableCell className="py-1.5">
                                      <Badge
                                        variant="outline"
                                        className="text-[10px]"
                                      >
                                        {entry.accessStatus === "ALLOWED"
                                          ? "Permitir"
                                          : "Denegar"}
                                      </Badge>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              </>
            )}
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
                  setFeedbackSuccess(`Carpeta renombrada a "${updated.name}".`);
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

      <Dialog
        open={applyPlantillaOpen}
        onOpenChange={(next) => {
          if (!next && !applyPlantillaMutation.isPending) {
            setApplyPlantillaOpen(false);
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Aplicar plantilla de carpetas</DialogTitle>
            <DialogDescription>
              Crea automáticamente las subcarpetas (y restricciones de herencia)
              definidas en la plantilla dentro de{" "}
              <strong>{selectedFolder?.label}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={applyForm.handleSubmit((values) => {
              if (!selectedFolder) return;
              setApplyPlantillaError(null);
              applyPlantillaMutation.mutate(
                {
                  id: values.plantillaId,
                  targetFolderId: selectedFolder.nodeId,
                },
                {
                  onSuccess: (res) => {
                    setApplyPlantillaOpen(false);
                    setFeedbackSuccess(
                      `Plantilla "${res.plantillaNombre}" aplicada: ${res.createdCount} carpeta(s) creada(s), ${res.skippedExistingCount} ya existente(s).`,
                    );
                  },
                  onError: (err) =>
                    setApplyPlantillaError(getApiErrorMessage(err)),
                },
              );
            })}
            className="space-y-4"
            noValidate
          >
            {applyPlantillaError && <ErrorAlert message={applyPlantillaError} />}

            <FormField
              label="Plantilla disponible"
              required
              error={applyForm.formState.errors.plantillaId?.message}
            >
              <Controller
                control={applyForm.control}
                name="plantillaId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={
                      plantillasQuery.isLoading ||
                      applyPlantillaMutation.isPending
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          plantillasQuery.isLoading
                            ? "Cargando plantillas..."
                            : "Seleccionar plantilla..."
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(plantillasQuery.data ?? []).map((pl) => (
                        <SelectItem key={pl.id} value={pl.id}>
                          {pl.nombre} ({pl.estructura.length} subcarpetas)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApplyPlantillaOpen(false)}
                disabled={applyPlantillaMutation.isPending}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={applyPlantillaMutation.isPending}
              >
                {applyPlantillaMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Aplicar plantilla
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
