import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useAddSiteGroupMemberMutation,
  useAddSitePersonMemberMutation,
  useRemoveSiteGroupMemberMutation,
  useRemoveSitePersonMemberMutation,
  useSitioDetalleQuery,
  useUpdateSiteGroupMemberRoleMutation,
  useUpdateSitePersonMemberRoleMutation,
} from "@/modules/repositorio/hooks/useSitios";
import {
  type AddSiteGroupMemberFormValues,
  addSiteGroupMemberSchema,
  type AddSitePersonMemberFormValues,
  addSitePersonMemberSchema,
} from "@/modules/repositorio/schemas/sitios.schema";
import type { AlfrescoSiteRole } from "@/modules/repositorio/types/sitios.types";
import {
  type SitioMiembrosPanelProps,
  SITE_ROLE_META,
} from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosPanel.shared";

export function useSitioMiembrosPanelState({
  sitio,
  autoridades,
}: SitioMiembrosPanelProps) {
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const groupForm = useForm<AddSiteGroupMemberFormValues>({
    resolver: zodResolver(addSiteGroupMemberSchema),
    defaultValues: {
      groupId: "",
      role: "SiteCollaborator",
    },
  });
  const userForm = useForm<AddSitePersonMemberFormValues>({
    resolver: zodResolver(addSitePersonMemberSchema),
    defaultValues: {
      username: "",
      role: "SiteCollaborator",
    },
  });
  const watchedGroupRole = useWatch({
    control: groupForm.control,
    name: "role",
  });
  const watchedUserRole = useWatch({
    control: userForm.control,
    name: "role",
  });
  const detalleQuery = useSitioDetalleQuery(sitio.id);
  const addGroupMutation = useAddSiteGroupMemberMutation();
  const updateGroupRoleMutation = useUpdateSiteGroupMemberRoleMutation();
  const removeGroupMutation = useRemoveSiteGroupMemberMutation();
  const addUserMutation = useAddSitePersonMemberMutation();
  const updateUserRoleMutation = useUpdateSitePersonMemberRoleMutation();
  const removeUserMutation = useRemoveSitePersonMemberMutation();
  const groupMembers = useMemo(
    () => detalleQuery.data?.groupMembers ?? [],
    [detalleQuery.data?.groupMembers],
  );
  const personMembers = useMemo(
    () => detalleQuery.data?.personMembers ?? [],
    [detalleQuery.data?.personMembers],
  );
  const availableGroups = useMemo(() => {
    const existing = new Set(groupMembers.map((m) => m.id));
    return (autoridades?.groups ?? []).filter(
      (g) => g.id !== "GROUP_EVERYONE" && !existing.has(g.id),
    );
  }, [autoridades?.groups, groupMembers]);
  const availableUsers = useMemo(() => {
    const existing = new Set(personMembers.map((m) => m.id));
    return (autoridades?.users ?? []).filter((u) => !existing.has(u.id));
  }, [autoridades?.users, personMembers]);
  const isBusy =
    addGroupMutation.isPending ||
    updateGroupRoleMutation.isPending ||
    removeGroupMutation.isPending ||
    addUserMutation.isPending ||
    updateUserRoleMutation.isPending ||
    removeUserMutation.isPending;
  const totalMembers = groupMembers.length + personMembers.length;
  const handleAddGroup = (values: AddSiteGroupMemberFormValues) => {
    setFeedbackError(null);
    addGroupMutation.mutate(
      { siteId: sitio.id, groupId: values.groupId, role: values.role },
      {
        onSuccess: () => {
          groupForm.reset({ groupId: "", role: values.role });
          toast.success("Grupo asignado al sitio");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };
  const handleUpdateGroupRole = useCallback(
    (groupId: string, role: AlfrescoSiteRole) => {
      setFeedbackError(null);
      updateGroupRoleMutation.mutate(
        { siteId: sitio.id, groupId, role },
        {
          onSuccess: () =>
            toast.success(
              "Rol del grupo actualizado",
              `Nuevo rol: ${SITE_ROLE_META[role].short}`,
            ),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [sitio.id, updateGroupRoleMutation],
  );
  const handleRemoveGroup = useCallback(
    (groupId: string, displayName: string) => {
      setFeedbackError(null);
      removeGroupMutation.mutate(
        { siteId: sitio.id, groupId },
        {
          onSuccess: () =>
            toast.success("Grupo removido del sitio", displayName),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [removeGroupMutation, sitio.id],
  );
  const handleAddUser = (values: AddSitePersonMemberFormValues) => {
    setFeedbackError(null);
    addUserMutation.mutate(
      { siteId: sitio.id, username: values.username, role: values.role },
      {
        onSuccess: () => {
          userForm.reset({ username: "", role: values.role });
          toast.success("Usuario agregado al sitio");
        },
        onError: (err) => setFeedbackError(getApiErrorMessage(err)),
      },
    );
  };
  const handleUpdateUserRole = useCallback(
    (username: string, role: AlfrescoSiteRole) => {
      setFeedbackError(null);
      updateUserRoleMutation.mutate(
        { siteId: sitio.id, username, role },
        {
          onSuccess: () =>
            toast.success(
              "Rol del usuario actualizado",
              `Nuevo rol: ${SITE_ROLE_META[role].short}`,
            ),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [sitio.id, updateUserRoleMutation],
  );
  const handleRemoveUser = useCallback(
    (username: string, displayName: string) => {
      setFeedbackError(null);
      removeUserMutation.mutate(
        { siteId: sitio.id, username },
        {
          onSuccess: () =>
            toast.success("Usuario removido del sitio", displayName),
          onError: (err) => setFeedbackError(getApiErrorMessage(err)),
        },
      );
    },
    [removeUserMutation, sitio.id],
  );

  return {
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
    handleUpdateGroupRole,
    handleRemoveGroup,
    handleAddUser,
    handleUpdateUserRole,
    handleRemoveUser,
  };
}
