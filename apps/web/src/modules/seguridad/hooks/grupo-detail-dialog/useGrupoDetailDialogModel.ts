import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import {
  useAddGrupoMiembrosMutation,
  useGrupoDetalleQuery,
  useRemoveGrupoMiembroMutation,
  useSyncGrupoRolesMutation,
} from "@/modules/seguridad/hooks/useGrupos";
import { useUsuariosQuery } from "@/modules/seguridad/hooks/useUsuarios";
import {
  type AddGrupoMiembrosFormValues,
  addGrupoMiembrosSchema,
  type SyncGrupoRolesFormValues,
  syncGrupoRolesSchema,
} from "@/modules/seguridad/schemas/grupos.schema";
import {
  type GrupoDetailDialogProps,
  DEFAULT_MEMBERS_VALUES,
  DEFAULT_ROLES_VALUES,
} from "@/modules/seguridad/components/grupo-detail-dialog/GrupoDetailDialog.shared";

export function useGrupoDetailDialogModel({
  grupo,
  onClose,
}: GrupoDetailDialogProps) {
  const detailQuery = useGrupoDetalleQuery(grupo?.id ?? null);
  const syncRolesMutation = useSyncGrupoRolesMutation();
  const addMembersMutation = useAddGrupoMiembrosMutation();
  const removeMemberMutation = useRemoveGrupoMiembroMutation();
  const [userSearch, setUserSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const membersForm = useForm<AddGrupoMiembrosFormValues>({
    resolver: zodResolver(addGrupoMiembrosSchema),
    defaultValues: DEFAULT_MEMBERS_VALUES,
  });
  const rolesForm = useForm<SyncGrupoRolesFormValues>({
    resolver: zodResolver(syncGrupoRolesSchema),
    defaultValues: DEFAULT_ROLES_VALUES,
  });
  const selectedNewUserIds = useWatch({
    control: membersForm.control,
    name: "userIds",
  });
  const selectedRoles = useWatch({
    control: rolesForm.control,
    name: "roles",
  });
  const candidateUsersQuery = useUsuariosQuery(
    {
      page: 1,
      limit: 25,
      search: userSearch.trim() || undefined,
    },
    Boolean(grupo),
  );
  useEffect(() => {
    if (!grupo) {
      membersForm.reset(DEFAULT_MEMBERS_VALUES);
      rolesForm.reset(DEFAULT_ROLES_VALUES);
      return;
    }

    membersForm.reset(DEFAULT_MEMBERS_VALUES);
  }, [grupo, membersForm, rolesForm]);
  useEffect(() => {
    if (grupo && detailQuery.data) {
      rolesForm.reset({
        roles: detailQuery.data.roles.map((r) => r.name),
      });
    }
  }, [grupo, detailQuery.data, rolesForm]);
  const memberIds = useMemo(
    () => new Set((detailQuery.data?.members ?? []).map((m) => m.id)),
    [detailQuery.data?.members],
  );
  const availableUsersToAdd = useMemo(
    () =>
      (candidateUsersQuery.data?.data ?? []).filter(
        (user) => !memberIds.has(user.id),
      ),
    [candidateUsersQuery.data?.data, memberIds],
  );
  const handleClose = () => {
    membersForm.reset(DEFAULT_MEMBERS_VALUES);
    rolesForm.reset(DEFAULT_ROLES_VALUES);
    setErrorMessage(null);
    setSuccessMessage(null);
    setUserSearch("");
    onClose();
  };
  const handleAddMembers = (values: AddGrupoMiembrosFormValues) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    addMembersMutation.mutate(
      { id: grupo.id, userIds: values.userIds },
      {
        onSuccess: (updated) => {
          membersForm.reset(DEFAULT_MEMBERS_VALUES);
          const alfrescoNote =
            updated.alfrescoSynced === true
              ? " y sincronizados con Alfresco"
              : updated.alfrescoSynced === false
                ? " (no se pudo sincronizar con Alfresco)"
                : "";
          setSuccessMessage(`Miembro(s) agregados al grupo${alfrescoNote}.`);
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };
  const handleRemoveMember = (userId: string) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    removeMemberMutation.mutate(
      { id: grupo.id, userId },
      {
        onSuccess: () => {
          setSuccessMessage("Usuario removido del grupo.");
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };
  const handleSaveRoles = (values: SyncGrupoRolesFormValues) => {
    if (!grupo) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    syncRolesMutation.mutate(
      { id: grupo.id, roles: values.roles },
      {
        onSuccess: () => {
          rolesForm.reset(values);
          setSuccessMessage("Roles heredados del grupo actualizados.");
        },
        onError: (error) => setErrorMessage(getApiErrorMessage(error)),
      },
    );
  };

  return {
    detailQuery,
    syncRolesMutation,
    addMembersMutation,
    removeMemberMutation,
    userSearch,
    setUserSearch,
    errorMessage,
    successMessage,
    setSuccessMessage,
    membersForm,
    rolesForm,
    selectedNewUserIds,
    selectedRoles,
    candidateUsersQuery,
    availableUsersToAdd,
    handleClose,
    handleAddMembers,
    handleRemoveMember,
    handleSaveRoles,
  };
}
