import { zodResolver } from "@hookform/resolvers/zod";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import {
  useSyncUsuarioGruposMutation,
  useSyncUsuarioRolesMutation,
  useUsuarioDetalleQuery,
} from "@/modules/seguridad/hooks/useUsuarios";
import {
  type UsuarioAccessFormValues,
  usuarioAccessSchema,
} from "@/modules/seguridad/schemas/usuarios.schema";
import { flattenGrupos } from "@/modules/seguridad/utils/grupos.util";
import {
  type UsuarioAccessDialogProps,
  DEFAULT_VALUES,
} from "@/modules/seguridad/components/usuario-access-dialog/UsuarioAccessDialog.shared";

export function useUsuarioAccessDialogModel({
  usuario,
  availableGrupos,
  onClose,
}: UsuarioAccessDialogProps) {
  const detailQuery = useUsuarioDetalleQuery(usuario?.id ?? null);
  const syncRolesMutation = useSyncUsuarioRolesMutation();
  const syncGruposMutation = useSyncUsuarioGruposMutation();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const form = useForm<UsuarioAccessFormValues>({
    resolver: zodResolver(usuarioAccessSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const selectedRoles = useWatch({ control: form.control, name: "roles" });
  const selectedGroupIds = useWatch({
    control: form.control,
    name: "groupIds",
  });
  const flatGrupos = useMemo(
    () => flattenGrupos(availableGrupos),
    [availableGrupos],
  );
  useEffect(() => {
    if (!usuario) {
      form.reset(DEFAULT_VALUES);
      return;
    }

    if (detailQuery.data) {
      form.reset({
        roles: detailQuery.data.roles.map((r) => r.name),
        groupIds: detailQuery.data.groups.map((g) => g.id),
      });
    }
  }, [usuario, detailQuery.data, form]);
  const handleClose = () => {
    form.reset(DEFAULT_VALUES);
    setErrorMessage(null);
    setSavedNotice(null);
    onClose();
  };
  const gestionadoEnAd = useGestionadoEnAd();
  const isSaving = syncRolesMutation.isPending || syncGruposMutation.isPending;
  const handleSaveAll = async (values: UsuarioAccessFormValues) => {
    if (!usuario) return;
    setErrorMessage(null);
    setSavedNotice(null);

    try {
      await syncRolesMutation.mutateAsync({
        id: usuario.id,
        roles: values.roles,
      });
      if (gestionadoEnAd) {
        form.reset(values);
        setSavedNotice("Roles actualizados correctamente.");
        return;
      }
      const updatedGroups = await syncGruposMutation.mutateAsync({
        id: usuario.id,
        groupIds: values.groupIds,
      });
      form.reset(values);
      const alfrescoNote =
        updatedGroups.alfrescoSynced === true
          ? " y grupos sincronizados con Alfresco"
          : updatedGroups.alfrescoSynced === false
            ? " (no se pudo sincronizar membresías con Alfresco)"
            : "";
      setSavedNotice(
        `Roles y grupos actualizados correctamente${alfrescoNote}.`,
      );
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    }
  };
  const inheritedRoles = useMemo(() => {
    if (!detailQuery.data) return [];
    const directSet = new Set(detailQuery.data.roles.map((r) => r.name));
    return detailQuery.data.effectiveRoles.filter(
      (r) => !directSet.has(r.name),
    );
  }, [detailQuery.data]);

  return {
    detailQuery,
    errorMessage,
    savedNotice,
    setSavedNotice,
    form,
    selectedRoles,
    selectedGroupIds,
    flatGrupos,
    handleClose,
    isSaving,
    handleSaveAll,
    inheritedRoles,
    gestionadoEnAd,
  };
}
