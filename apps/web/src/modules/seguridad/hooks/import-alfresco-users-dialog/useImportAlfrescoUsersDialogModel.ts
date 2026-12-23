import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import {
  useAlfrescoImportPreviewQuery,
  useImportarUsuariosAlfrescoMutation,
} from "@/modules/seguridad/hooks/useAlfrescoSync";
import {
  type ImportAlfrescoUsersFormValues,
  importAlfrescoUsersSchema,
} from "@/modules/seguridad/schemas/alfresco-sync.schema";
import type { ImportAlfrescoUsersResult } from "@/modules/seguridad/types/alfresco-sync.types";
import {
  type ImportAlfrescoUsersDialogProps,
  DEFAULT_VALUES,
} from "@/modules/seguridad/components/import-alfresco-users-dialog/ImportAlfrescoUsersDialog.shared";

export function useImportAlfrescoUsersDialogModel({
  open,
  onOpenChange,
  onImported,
}: ImportAlfrescoUsersDialogProps) {
  const [search, setSearch] = useState("");
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [importResult, setImportResult] =
    useState<ImportAlfrescoUsersResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const previewQuery = useAlfrescoImportPreviewQuery(open);
  const importMutation = useImportarUsuariosAlfrescoMutation();
  const form = useForm<ImportAlfrescoUsersFormValues>({
    resolver: zodResolver(importAlfrescoUsersSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const selectedUsernames = useWatch({
    control: form.control,
    name: "usernames",
  });
  const pendingEnabledUsernames = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    return users
      .filter((u) => !u.isSystem && !u.existsInKeycloak && u.enabled)
      .map((u) => u.username);
  }, [previewQuery.data?.users]);
  const selectableUsernames = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    return users
      .filter((u) => !u.isSystem && !u.existsInKeycloak)
      .map((u) => u.username);
  }, [previewQuery.data?.users]);
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      form.reset(DEFAULT_VALUES);
      setSearch("");
      setShowAllUsers(false);
      setImportResult(null);
      setSubmitError(null);
    }
    onOpenChange(nextOpen);
  };
  useEffect(() => {
    if (open && previewQuery.data && !importResult) {
      form.setValue("usernames", pendingEnabledUsernames, {
        shouldValidate: false,
      });
    }
  }, [open, previewQuery.data, pendingEnabledUsernames, importResult, form]);
  const filteredUsers = useMemo(() => {
    const users = previewQuery.data?.users ?? [];
    const term = search.trim().toLowerCase();

    return users.filter((u) => {
      if (!showAllUsers && (u.isSystem || u.existsInKeycloak)) {
        return false;
      }
      if (!term) return true;
      return (
        u.username.toLowerCase().includes(term) ||
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    });
  }, [previewQuery.data?.users, search, showAllUsers]);
  const handleSubmit = (values: ImportAlfrescoUsersFormValues) => {
    setSubmitError(null);
    importMutation.mutate(
      {
        usernames: values.usernames,
        defaultPassword: values.defaultPassword,
        temporaryPassword: values.temporaryPassword,
        syncGroups: values.syncGroups,
        roles: values.roles.length > 0 ? values.roles : undefined,
        includeDisabled: true,
      },
      {
        onSuccess: (result) => {
          setImportResult(result);
          onImported?.(result);
        },
        onError: (error) => {
          setSubmitError(getApiErrorMessage(error));
        },
      },
    );
  };
  const summary = previewQuery.data?.summary;

  return {
    search,
    setSearch,
    showAllUsers,
    setShowAllUsers,
    importResult,
    setImportResult,
    submitError,
    previewQuery,
    importMutation,
    form,
    selectedUsernames,
    selectableUsernames,
    handleOpenChange,
    filteredUsers,
    handleSubmit,
    summary,
  };
}
