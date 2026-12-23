import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
  useApplyPlantillaMutation,
  usePlantillasQuery,
} from "@/modules/catalogos";
import {
  useNodePermissionsQuery,
  useUpdateNodePermissionsMutation,
} from "@/modules/repositorio/hooks/useNodos";
import {
  type AddNodePermissionRuleFormValues,
  addNodePermissionRuleSchema,
} from "@/modules/repositorio/schemas/nodos.schema";
import type { NodePermissionEntry } from "@/modules/repositorio/types/nodos.types";
import { type AuthorityAutocompleteOption } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { type SitioFolderAclCardProps } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCard.shared";

export function useSitioFolderAclCardModel({
  nodeId,
  folderLabel,
  autoridades,
}: SitioFolderAclCardProps) {
  const permsQuery = useNodePermissionsQuery(nodeId);
  const updatePermsMutation = useUpdateNodePermissionsMutation();
  const plantillasQuery = usePlantillasQuery(true);
  const applyPlantillaMutation = useApplyPlantillaMutation();
  const [isInheritanceEnabled, setIsInheritanceEnabled] = useState(true);
  const [localEntries, setLocalEntries] = useState<NodePermissionEntry[]>([]);
  const [dirty, setDirty] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [authorityKind, setAuthorityKind] = useState<"group" | "user">("group");
  useEffect(() => {
    if (!permsQuery.data) return;
    setIsInheritanceEnabled(permsQuery.data.isInheritanceEnabled);
    setLocalEntries(permsQuery.data.locallySet);
    setDirty(false);
  }, [permsQuery.data]);
  const authorityOptions = useMemo<AuthorityAutocompleteOption[]>(() => {
    if (authorityKind === "group") {
      return (autoridades?.groups ?? []).map((g) => ({
        value: g.id,
        label: g.displayName || g.id,
        subtitle: g.id,
      }));
    }
    return (autoridades?.users ?? []).map((u) => ({
      value: u.id,
      label:
        u.displayName ||
        [u.firstName, u.lastName].filter(Boolean).join(" ") ||
        u.id,
      subtitle: u.email || u.id,
    }));
  }, [autoridades, authorityKind]);
  const addRuleForm = useForm<AddNodePermissionRuleFormValues>({
    resolver: zodResolver(addNodePermissionRuleSchema),
    defaultValues: {
      authorityId: "",
      name: "Collaborator",
      accessStatus: "ALLOWED",
    },
  });
  const plantillaForm = useForm<ApplyPlantillaFormValues>({
    resolver: zodResolver(applyPlantillaFormSchema),
    defaultValues: { plantillaId: "" },
  });
  const handleAddRule = addRuleForm.handleSubmit((values) => {
    const exists = localEntries.some(
      (e) => e.authorityId === values.authorityId && e.name === values.name,
    );
    if (exists) {
      toast.error("Esa regla ya existe en los permisos locales");
      return;
    }
    setLocalEntries((prev) => [
      ...prev,
      {
        authorityId: values.authorityId,
        name: values.name,
        accessStatus: values.accessStatus,
      },
    ]);
    setDirty(true);
    addRuleForm.reset({
      authorityId: "",
      name: values.name,
      accessStatus: "ALLOWED",
    });
  });
  const handleSave = () => {
    setActionError(null);
    updatePermsMutation.mutate(
      {
        nodeId,
        payload: {
          isInheritanceEnabled,
          locallySet: localEntries,
        },
      },
      {
        onSuccess: () => {
          setDirty(false);
          toast.success("Permisos ACL actualizados", folderLabel);
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  };
  const handleApplyPlantilla = plantillaForm.handleSubmit((values) => {
    applyPlantillaMutation.mutate(
      {
        id: values.plantillaId,
        targetFolderId: nodeId,
      },
      {
        onSuccess: (res) => {
          setTemplateDialogOpen(false);
          plantillaForm.reset();
          toast.success(
            "Plantilla ACL aplicada",
            `${res.createdCount} carpeta(s) creadas y ${res.aclAppliedCount} ACL aplicadas.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });

  return {
    permsQuery,
    updatePermsMutation,
    plantillasQuery,
    applyPlantillaMutation,
    isInheritanceEnabled,
    setIsInheritanceEnabled,
    localEntries,
    setLocalEntries,
    dirty,
    setDirty,
    templateDialogOpen,
    setTemplateDialogOpen,
    actionError,
    authorityKind,
    setAuthorityKind,
    authorityOptions,
    addRuleForm,
    plantillaForm,
    handleAddRule,
    handleSave,
    handleApplyPlantilla,
  };
}
