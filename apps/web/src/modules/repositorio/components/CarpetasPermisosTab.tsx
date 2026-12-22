import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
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
  Tags,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
  SearchInput,
  type DataTableColumnDef,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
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
  useUpdateNodePermissionsMutation,
  useUpdateRepoFolderMutation,
} from "../hooks/useNodos";
import { useSitiosQuery } from "../hooks/useSitios";
import {
  type AddNodePermissionRuleFormValues,
  addNodePermissionRuleSchema,
  updateNodePermissionsSchema,
} from "../schemas/nodos.schema";
import type { RepositorioAutoridadesResponse } from "../types/autoridades.types";
import type {
  AlfrescoNodeRole,
  NodePermissionEntry,
} from "../types/nodos.types";
import {
  AuthorityAutocomplete,
  type AuthorityAutocompleteOption,
} from "./AuthorityAutocomplete";
import { CarpetaMetadatosPanel } from "./CarpetaMetadatosPanel";
import { FolderFormDialog } from "./FolderFormDialog";
import { NodoComentariosPanel } from "./NodoComentariosPanel";
import { NodoContenidoList } from "./NodoContenidoList";
import { NodoTagsPanel } from "./NodoTagsPanel";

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
  { short: string; help: string; dotClass: string }
> = {
  Coordinator: {
    short: "Coordinador",
    help: "Control total: ver, subir, editar, borrar y cambiar permisos.",
    dotClass: "bg-primary",
  },
  Collaborator: {
    short: "Colaborador",
    help: "Puede ver, subir y editar cualquier archivo de la carpeta.",
    dotClass: "bg-emerald-500",
  },
  Contributor: {
    short: "Contribuidor",
    help: "Puede ver y subir archivos nuevos (solo edita los suyos).",
    dotClass: "bg-sky-500",
  },
  Editor: {
    short: "Editor",
    help: "Puede ver y editar archivos existentes, sin crear nuevos.",
    dotClass: "bg-amber-500",
  },
  Consumer: {
    short: "Lector",
    help: "Solo lectura y descarga de documentos.",
    dotClass: "bg-muted-foreground/60",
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

function getRoleDotClass(role: string): string {
  if (role in NODE_ROLE_META) {
    return NODE_ROLE_META[role as AlfrescoNodeRole].dotClass;
  }
  return "bg-muted-foreground/60";
}

function formatAuthorityReadable(
  authorityId: string,
  authorityMap: Map<
    string,
    { label: string; sub?: string; kind: "group" | "user" }
  >,
): { label: string; sub?: string; kind: "group" | "user" } {
  const known = authorityMap.get(authorityId);
  if (known) return known;

  const siteMatch =
    /^GROUP_site_(.+)_(SiteManager|SiteCollaborator|SiteContributor|SiteConsumer)$/.exec(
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
  canRenameOrDelete: boolean;
  icon?: "site" | "root" | "folder";
  selectedNodeId: string | null;
  onSelect: (folder: SelectedRepoFolder) => void;
}

function AdminFolderTreeNode({
  nodeId,
  name,
  label,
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
      return (
        <Building2
          className={cn(
            "size-3.5 shrink-0",
            isSelected ? "text-primary" : "text-primary/80",
          )}
        />
      );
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
          "flex items-center gap-1 rounded-md px-1.5 py-1.5 text-xs transition-colors",
          isSelected
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground hover:bg-muted/70",
        )}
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
        <div className="ml-3.5 border-l border-border/60 pl-2">
          {childrenQuery.isError ? (
            <p className="py-1 pl-2 text-[11px] text-destructive">
              {getApiErrorMessage(childrenQuery.error)}
            </p>
          ) : subfolders.length === 0 && !childrenQuery.isLoading ? (
            <p className="py-1 pl-2 text-[11px] italic text-muted-foreground/75">
              Sin subcarpetas
            </p>
          ) : (
            subfolders.map((child) => (
              <AdminFolderTreeNode
                key={child.id}
                nodeId={child.id}
                name={child.name}
                label={child.name}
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
  const [treeSearch, setTreeSearch] = useState("");
  const [copiedPath, setCopiedPath] = useState(false);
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
  const [folderSubTab, setFolderSubTab] = useState<
    "acl" | "metadatos" | "contenido" | "colaboracion"
  >("acl");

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

  const sitiosWithDocLib = useMemo(() => {
    const query = treeSearch.trim().toLowerCase();
    return (sitiosQuery.data?.items ?? []).filter((s) => {
      if (!s.documentLibraryId) return false;
      if (!query) return true;
      return (
        s.title.toLowerCase().includes(query) ||
        s.id.toLowerCase().includes(query)
      );
    });
  }, [sitiosQuery.data?.items, treeSearch]);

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

  const groupAutocompleteOptions = useMemo<AuthorityAutocompleteOption[]>(
    () =>
      (autoridades?.groups ?? []).map((g) => ({
        value: g.id,
        label: g.displayName,
        subtitle: g.id,
      })),
    [autoridades?.groups],
  );

  const userAutocompleteOptions = useMemo<AuthorityAutocompleteOption[]>(
    () =>
      (autoridades?.users ?? []).map((u) => ({
        value: u.id,
        label: u.displayName || u.id,
        subtitle: u.email ? `@${u.id} · ${u.email}` : `@${u.id}`,
        keywords: `${u.firstName ?? ""} ${u.lastName ?? ""} ${u.email ?? ""}`,
        badge: u.enabled === false ? "Deshabilitado" : undefined,
      })),
    [autoridades?.users],
  );

  const handleCopyPath = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPath(true);
      toast.success("Ruta copiada al portapapeles", value);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      toast.error("No se pudo copiar la ruta");
    }
  };

  const handleAddLocalPermission = (values: AddNodePermissionRuleFormValues) => {
    setFeedbackError(null);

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

  const handleRemoveLocalPermission = useCallback(
    (index: number) => {
      if (!selectedFolder) return;
      setDraft((prev) => {
        const base =
          prev && prev.nodeId === selectedFolder.nodeId
            ? prev
            : {
                nodeId: selectedFolder.nodeId,
                isInheritanceEnabled:
                  permissionsQuery.data?.isInheritanceEnabled ?? true,
                locallySet: permissionsQuery.data?.locallySet ?? [],
              };
        return {
          ...base,
          locallySet: base.locallySet.filter((_, idx) => idx !== index),
        };
      });
    },
    [
      permissionsQuery.data?.isInheritanceEnabled,
      permissionsQuery.data?.locallySet,
      selectedFolder,
    ],
  );

  const localPermissionColumns = useMemo<
    DataTableColumnDef<NodePermissionEntry>[]
  >(
    () => [
      {
        id: "authority",
        accessorFn: (entry) => {
          const info = formatAuthorityReadable(entry.authorityId, authorityMap);
          return `${info.label} ${entry.authorityId}`;
        },
        meta: {
          label: "Grupo / Usuario",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Grupo / Usuario" />
        ),
        cell: ({ row }) => {
          const info = formatAuthorityReadable(
            row.original.authorityId,
            authorityMap,
          );
          return (
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-md",
                  info.kind === "group"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {info.kind === "group" ? (
                  <Users className="size-3.5" />
                ) : (
                  <User className="size-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {info.label}
                </div>
                {info.sub && (
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    {info.sub}
                  </div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        meta: {
          label: "Permiso",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Permiso" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className="h-5 gap-1.5 px-2 text-[11px] font-medium"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                getRoleDotClass(row.original.name),
              )}
            />
            {formatRoleShort(row.original.name)}
          </Badge>
        ),
      },
      {
        accessorKey: "accessStatus",
        meta: {
          label: "Acceso",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Acceso" />
        ),
        cell: ({ row }) =>
          row.original.accessStatus === "ALLOWED" ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-2 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
            >
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Permitir
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-destructive/35 bg-destructive/10 px-2 text-[10px] font-medium text-destructive"
            >
              <span className="size-1.5 rounded-full bg-destructive" />
              Denegar
            </Badge>
          ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Quitar",
          headerClassName: "h-8 w-12 text-right text-xs",
          cellClassName: "py-2 text-right",
        },
        header: "Quitar",
        cell: ({ row }) => (
          <ActionIconButton
            label="Quitar regla"
            icon={<Trash2 className="size-3.5" />}
            destructive
            onClick={() => handleRemoveLocalPermission(row.index)}
          />
        ),
      },
    ],
    [authorityMap, handleRemoveLocalPermission],
  );

  const inheritedPermissionColumns = useMemo<
    DataTableColumnDef<NodePermissionEntry>[]
  >(
    () => [
      {
        id: "authority",
        accessorFn: (entry) => {
          const info = formatAuthorityReadable(entry.authorityId, authorityMap);
          return `${info.label} ${entry.authorityId}`;
        },
        meta: {
          label: "Origen (Grupo / Usuario)",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Origen (Grupo / Usuario)"
          />
        ),
        cell: ({ row }) => {
          const info = formatAuthorityReadable(
            row.original.authorityId,
            authorityMap,
          );
          return (
            <div className="flex items-center gap-2">
              {info.kind === "group" ? (
                <Users className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <User className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {info.label}
                </div>
                {info.sub && (
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    {info.sub}
                  </div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        meta: {
          label: "Permiso",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Permiso" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="h-5 px-2 text-[11px] font-normal">
            {formatRoleShort(row.original.name)}
          </Badge>
        ),
      },
      {
        accessorKey: "accessStatus",
        meta: {
          label: "Acceso",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Acceso" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="h-5 px-2 text-[10px]">
            {row.original.accessStatus === "ALLOWED" ? "Permitir" : "Denegar"}
          </Badge>
        ),
      },
    ],
    [authorityMap],
  );

  const handleSavePermissions = () => {
    if (!selectedFolder) return;
    setFeedbackError(null);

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
          toast.success(
            "Permisos ACL guardados",
            `Se actualizaron las reglas de "${selectedFolder.label}" en Alfresco.`,
          );
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };

  const folderDisplayPath =
    permissionsQuery.data?.path ?? selectedFolder?.nodeId ?? "";

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[315px_minmax(0,1fr)]">
      {/* Columna izquierda: Explorador de carpetas */}
      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <CardHeader className="gap-2.5 border-b border-border/70 px-3.5 py-3.5">
          <div>
            <CardTitle className="text-sm font-semibold">
              Explorador de carpetas
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              Expande un sitio o la raíz para gestionar estructura y ACL.
            </CardDescription>
          </div>
          <SearchInput
            value={treeSearch}
            onChange={setTreeSearch}
            placeholder="Filtrar sitios..."
          />
        </CardHeader>

        <CardContent className="max-h-[600px] space-y-1 overflow-y-auto p-2.5">
          {sitiosQuery.isLoading ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Skeleton className="size-4 rounded" />
                  <Skeleton className="h-4 flex-1 rounded" />
                </div>
              ))}
            </div>
          ) : sitiosQuery.isError ? (
            <ErrorAlert message={getApiErrorMessage(sitiosQuery.error)} />
          ) : (
            <>
              <div className="flex items-center justify-between px-1.5 pb-1 pt-0.5">
                <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Sitios
                </span>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {sitiosWithDocLib.length}
                </span>
              </div>

              {sitiosWithDocLib.length === 0 ? (
                <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                  {treeSearch.trim()
                    ? "Sin sitios coincidentes."
                    : "No hay sitios creados."}
                </p>
              ) : (
                <div className="space-y-0.5">
                  {sitiosWithDocLib.map((site) => (
                    <AdminFolderTreeNode
                      key={site.id}
                      nodeId={site.documentLibraryId!}
                      name="documentLibrary"
                      label={site.title}
                      canRenameOrDelete={false}
                      icon="site"
                      selectedNodeId={selectedFolder?.nodeId ?? null}
                      onSelect={(folder) => {
                        setFeedbackError(null);
                        selectFolder(folder);
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="mt-2.5 border-t border-border/70 px-1.5 pb-1 pt-2.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Repositorio raíz
              </div>
              <AdminFolderTreeNode
                nodeId="root"
                name="Company Home"
                label="Company Home"
                canRenameOrDelete={false}
                icon="root"
                selectedNodeId={selectedFolder?.nodeId ?? null}
                onSelect={(folder) => {
                  setFeedbackError(null);
                  selectFolder(folder);
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Columna derecha: Gestión de carpeta y ACL */}
      <div className="min-w-0 space-y-3">
        {!selectedFolder ? (
          <Card className="gap-0 border-border/80 py-0">
            <CardContent className="p-6">
              <EmptyState
                icon={<FolderLock />}
                title="Selecciona una carpeta en el explorador"
                description="Al elegir un sitio o subcarpeta podrás crear subcarpetas, aplicar plantillas, configurar herencia y asignar reglas ACL a grupos o usuarios."
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {feedbackError && <ErrorAlert message={feedbackError} />}

            {/* Barra de cambios pendientes sticky */}
            {isDirty && (
              <div className="sticky top-2 z-10 flex flex-col gap-2.5 rounded-xl border border-amber-500/50 bg-amber-50/95 px-4 py-3 shadow-md backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between dark:bg-amber-950/90">
                <div className="flex items-center gap-2.5 text-xs font-medium text-amber-900 dark:text-amber-100">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="size-4" />
                  </div>
                  <span>
                    Tienes cambios de permisos sin guardar. Aplícalos para
                    persistirlos en Alfresco.
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 bg-background text-xs"
                    onClick={() => {
                      setDraft(null);
                      setFeedbackError(null);
                    }}
                    disabled={updatePermissionsMutation.isPending}
                  >
                    <RotateCcw className="size-3.5" />
                    Descartar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    onClick={handleSavePermissions}
                    disabled={updatePermissionsMutation.isPending}
                  >
                    {updatePermissionsMutation.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                    Guardar cambios
                  </Button>
                </div>
              </div>
            )}

            {/* Header de carpeta seleccionada */}
            <Card className="gap-0 border-border/80 py-0">
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                    <FolderOpen className="size-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
                        {permissionsQuery.data?.name ?? selectedFolder.label}
                      </h3>
                      {inheritanceEnabled ? (
                        <Badge
                          variant="outline"
                          className="h-5 shrink-0 gap-1 border-emerald-500/30 bg-emerald-500/10 px-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                        >
                          <LockOpen className="size-2.5" />
                          Hereda del padre
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="h-5 shrink-0 gap-1 border-destructive/35 bg-destructive/10 px-2 text-[11px] font-medium text-destructive"
                        >
                          <Lock className="size-2.5" />
                          Acceso restringido
                        </Badge>
                      )}
                    </div>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => void handleCopyPath(folderDisplayPath)}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
                        >
                          <span className="truncate">{folderDisplayPath}</span>
                          {copiedPath ? (
                            <Check className="size-3 shrink-0 text-emerald-600" />
                          ) : (
                            <Copy className="size-3 shrink-0 opacity-70" />
                          )}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        Copiar ruta / ID del nodo
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => {
                      setFolderFormError(null);
                      setFolderDialogMode("create");
                    }}
                  >
                    <FolderPlus className="size-3.5" />
                    Subcarpeta
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => {
                      setApplyPlantillaError(null);
                      applyForm.reset({ plantillaId: "" });
                      setApplyPlantillaOpen(true);
                    }}
                  >
                    <FolderKanban className="size-3.5" />
                    Plantilla
                  </Button>
                  {selectedFolder.canRenameOrDelete && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => {
                          setFolderFormError(null);
                          setFolderDialogMode("edit");
                        }}
                      >
                        <Pencil className="size-3.5" />
                        Renombrar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
                        onClick={() => setConfirmDeleteOpen(true)}
                      >
                        <Trash2 className="size-3.5" />
                        Eliminar
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Sub-navegación de la carpeta seleccionada: Permisos ACL vs Metadatos */}
            <div className="flex items-center gap-1 rounded-lg bg-muted/70 p-1 w-fit">
              <button
                type="button"
                onClick={() => setFolderSubTab("acl")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  folderSubTab === "acl"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <FolderLock className="size-3.5" />
                Permisos ACL
              </button>
              <button
                type="button"
                onClick={() => setFolderSubTab("metadatos")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  folderSubTab === "metadatos"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Tags className="size-3.5" />
                Metadatos
              </button>
              <button
                type="button"
                onClick={() => setFolderSubTab("contenido")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  folderSubTab === "contenido"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <FolderOpen className="size-3.5" />
                Contenido y Versiones
              </button>
              <button
                type="button"
                onClick={() => setFolderSubTab("colaboracion")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  folderSubTab === "colaboracion"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Info className="size-3.5" />
                Tags y Comentarios
              </button>
            </div>

            {folderSubTab === "colaboracion" ? (
              <div className="space-y-3">
                <NodoTagsPanel nodeId={selectedFolder.nodeId} />
                <NodoComentariosPanel nodeId={selectedFolder.nodeId} />
              </div>
            ) : folderSubTab === "contenido" ? (
              <NodoContenidoList
                folderId={selectedFolder.nodeId}
                folderName={permissionsQuery.data?.name ?? selectedFolder.label}
              />
            ) : folderSubTab === "metadatos" ? (
              <CarpetaMetadatosPanel
                nodeId={selectedFolder.nodeId}
                folderName={permissionsQuery.data?.name ?? selectedFolder.label}
              />
            ) : permissionsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            ) : permissionsQuery.isError ? (
              <ErrorAlert
                message={getApiErrorMessage(permissionsQuery.error)}
              />
            ) : (
              <>
                {/* Herencia de permisos */}
                <Card className="gap-0 overflow-hidden border-border/80 py-0">
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                          inheritanceEnabled
                            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                            : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {inheritanceEnabled ? (
                          <LockOpen className="size-4" />
                        ) : (
                          <Lock className="size-4" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <Label
                          htmlFor="acl-inheritance-switch"
                          className="cursor-pointer text-sm font-semibold text-foreground"
                        >
                          Herencia de permisos del padre
                        </Label>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {inheritanceEnabled
                            ? "Activada: los grupos y usuarios del sitio o carpeta superior también pueden acceder aquí."
                            : "Desactivada (carpeta privada): solo pueden acceder los grupos o usuarios con regla específica abajo."}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                      <span
                        className={cn(
                          "text-xs font-medium",
                          inheritanceEnabled
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-destructive",
                        )}
                      >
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
                    <div className="flex items-center gap-2 border-t border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 sm:px-5 dark:text-amber-300">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      <span>
                        Sin herencia y sin permisos locales, únicamente los
                        administradores tendrán acceso. Agrega al menos un grupo
                        o usuario abajo.
                      </span>
                    </div>
                  )}
                </Card>

                {/* Permisos específicos (Locales) */}
                <Card className="gap-0 border-border/80 py-0">
                  <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-sm font-semibold">
                          Permisos específicos de esta carpeta
                        </CardTitle>
                        <Badge
                          variant="secondary"
                          className="h-5 rounded-full px-2 text-[10px] font-medium tabular-nums"
                        >
                          {localEntries.length}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="text-xs">
                      Otorga acceso adicional o restringe explícitamente a
                      grupos y usuarios puntuales.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4 p-4 sm:p-5">
                    <form
                      onSubmit={ruleForm.handleSubmit(handleAddLocalPermission)}
                      className="space-y-3 rounded-lg border border-border/75 bg-muted/25 p-3.5"
                      noValidate
                    >
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="space-y-1.5 sm:col-span-4">
                          <Label className="text-xs font-medium text-muted-foreground">
                            Asignar a
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="authorityKind"
                            render={({ field }) => (
                              <div className="grid h-9 grid-cols-2 rounded-lg border border-border/80 bg-muted/60 p-0.5">
                                <button
                                  type="button"
                                  className={cn(
                                    "flex items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-all",
                                    field.value === "group"
                                      ? "bg-background text-foreground shadow-2xs"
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
                                    "flex items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-all",
                                    field.value === "user"
                                      ? "bg-background text-foreground shadow-2xs"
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

                        <div className="space-y-1.5 sm:col-span-8">
                          <Label className="text-xs font-medium text-muted-foreground">
                            {watchedAuthorityKind === "group"
                              ? "Grupo organizacional"
                              : "Usuario de Alfresco"}
                          </Label>
                          <Controller
                            control={ruleForm.control}
                            name="authorityId"
                            render={({ field }) => (
                              <AuthorityAutocomplete
                                kind={watchedAuthorityKind}
                                options={
                                  watchedAuthorityKind === "group"
                                    ? groupAutocompleteOptions
                                    : userAutocompleteOptions
                                }
                                value={field.value}
                                onChange={(nextValue) => {
                                  field.onChange(nextValue);
                                  if (nextValue) {
                                    ruleForm.clearErrors("authorityId");
                                  }
                                }}
                                placeholder={
                                  watchedAuthorityKind === "group"
                                    ? "Buscar o elegir grupo..."
                                    : "Buscar o elegir usuario..."
                                }
                              />
                            )}
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                        <div className="space-y-1.5 sm:col-span-5">
                          <Label className="text-xs font-medium text-muted-foreground">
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
                                <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {NODE_ROLE_OPTIONS.map((role) => (
                                    <SelectItem key={role} value={role}>
                                      <span className="inline-flex items-center gap-2">
                                        <span
                                          className={cn(
                                            "size-1.5 rounded-full",
                                            NODE_ROLE_META[role].dotClass,
                                          )}
                                        />
                                        {NODE_ROLE_META[role].short}
                                      </span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>

                        <div className="space-y-1.5 sm:col-span-4">
                          <Label className="text-xs font-medium text-muted-foreground">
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
                                <SelectTrigger className="h-9 w-full min-w-0 bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="ALLOWED">
                                    <span className="inline-flex items-center gap-2">
                                      <span className="size-1.5 rounded-full bg-emerald-500" />
                                      Permitir acceso
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="DENIED">
                                    <span className="inline-flex items-center gap-2">
                                      <span className="size-1.5 rounded-full bg-destructive" />
                                      Denegar acceso
                                    </span>
                                  </SelectItem>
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
                          >
                            <Plus className="size-3.5" />
                            Agregar regla
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-md bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                        <Info className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                        <span>
                          <strong className="font-medium text-foreground">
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

                    <DataTable
                      columns={localPermissionColumns}
                      data={localEntries}
                      getRowId={(entry, idx) =>
                        `${entry.authorityId}-${entry.name}-${entry.accessStatus}-${idx}`
                      }
                      showColumnToggle={false}
                      searchable={localEntries.length > 5}
                      searchPlaceholder="Filtrar reglas locales..."
                      emptyState={
                        <div className="rounded-lg border border-dashed border-border/80 bg-muted/15 px-4 py-6 text-center">
                          <p className="text-xs font-medium text-foreground">
                            Sin reglas específicas
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Esta carpeta usa únicamente los permisos heredados
                            del sitio o carpeta superior.
                          </p>
                        </div>
                      }
                    />
                  </CardContent>
                </Card>

                {/* Permisos heredados (colapsable) */}
                <Card className="gap-0 overflow-hidden border-border/80 py-0">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 sm:px-5"
                    onClick={() => setShowInherited((prev) => !prev)}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {showInherited ? (
                        <ChevronDown className="size-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="size-4 text-muted-foreground" />
                      )}
                      <span className="text-xs font-semibold text-foreground">
                        Permisos heredados del sitio o padre
                      </span>
                      <Badge
                        variant="secondary"
                        className="h-5 rounded-full px-1.5 text-[10px] font-medium tabular-nums"
                      >
                        {inheritedEntries.length}
                      </Badge>
                      {!inheritanceEnabled && (
                        <Badge
                          variant="outline"
                          className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                        >
                          Inactivos (herencia desactivada)
                        </Badge>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      Solo lectura
                    </span>
                  </button>

                  {showInherited && (
                    <CardContent className="border-t border-border/70 p-4 sm:px-5">
                      {inheritedEntries.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Esta carpeta no hereda permisos externos.
                        </p>
                      ) : (
                        <div
                          className={cn(
                            "transition-opacity",
                            !inheritanceEnabled && "opacity-55",
                          )}
                        >
                          <DataTable
                            columns={inheritedPermissionColumns}
                            data={inheritedEntries}
                            getRowId={(entry, idx) =>
                              `inh-${entry.authorityId}-${entry.name}-${idx}`
                            }
                            showColumnToggle={false}
                            searchable={inheritedEntries.length > 5}
                            searchPlaceholder="Filtrar permisos heredados..."
                          />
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
                  toast.success(
                    "Subcarpeta creada",
                    `"${created.name}" fue creada dentro de ${selectedFolder.label}.`,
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
                  toast.success(
                    "Carpeta renombrada",
                    `Nuevo nombre: "${updated.name}".`,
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
                toast.success(
                  "Carpeta enviada a la papelera",
                  `"${selectedFolder.name}" puede restaurarse desde la pestaña Papelera.`,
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
                    toast.success(
                      `Plantilla "${res.plantillaNombre}" aplicada`,
                      `${res.createdCount} carpeta(s) creada(s), ${res.skippedExistingCount} ya existente(s).`,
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
