import { useState } from "react";
import {
  useCreateUsuarioMutation,
  useDeleteUsuarioMutation,
  useResetUsuarioPasswordMutation,
  useUpdateUsuarioMutation,
  useUsuariosQuery,
} from "@/modules/seguridad/hooks/useUsuarios";
import type { SeguridadUsuario } from "@/modules/seguridad/types/usuarios.types";

export function useUsuariosTabState() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editing, setEditing] = useState<SeguridadUsuario | null>(null);
  const [managingAccess, setManagingAccess] = useState<SeguridadUsuario | null>(
    null,
  );
  const [managingTwoFactor, setManagingTwoFactor] =
    useState<SeguridadUsuario | null>(null);
  const [resettingPassword, setResettingPassword] =
    useState<SeguridadUsuario | null>(null);
  const [deleting, setDeleting] = useState<SeguridadUsuario | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const usuariosQuery = useUsuariosQuery({
    page,
    limit: 15,
    search: search.trim() || undefined,
    enabled: statusFilter === "ALL" ? undefined : statusFilter === "ENABLED",
  });
  const createMutation = useCreateUsuarioMutation();
  const updateMutation = useUpdateUsuarioMutation();
  const resetPasswordMutation = useResetUsuarioPasswordMutation();
  const deleteMutation = useDeleteUsuarioMutation();
  const items = usuariosQuery.data?.data ?? [];
  const meta = usuariosQuery.data?.meta;

  return {
    setPage,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    isCreateOpen,
    setIsCreateOpen,
    isImportOpen,
    setIsImportOpen,
    editing,
    setEditing,
    managingAccess,
    setManagingAccess,
    managingTwoFactor,
    setManagingTwoFactor,
    resettingPassword,
    setResettingPassword,
    deleting,
    setDeleting,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    usuariosQuery,
    createMutation,
    updateMutation,
    resetPasswordMutation,
    deleteMutation,
    items,
    meta,
  };
}
