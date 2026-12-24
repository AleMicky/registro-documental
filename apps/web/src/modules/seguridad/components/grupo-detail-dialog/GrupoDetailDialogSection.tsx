import type { UseQueryResult } from "@tanstack/react-query";
import type { SeguridadGrupoDetalle } from "@/modules/seguridad/types/grupos.types";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import { UserMinus } from "lucide-react";
import { ActionIconButton } from "@/components/common";
import { useGrupoDetailDialogModel } from "@/modules/seguridad/hooks/grupo-detail-dialog/useGrupoDetailDialogModel";

interface GrupoDetailDialogSectionProps {
  detailQuery: UseQueryResult<SeguridadGrupoDetalle, Error>;
  removeMemberMutation: ReturnType<
    typeof useGrupoDetailDialogModel
  >["removeMemberMutation"];
  handleRemoveMember: ReturnType<
    typeof useGrupoDetailDialogModel
  >["handleRemoveMember"];
}

export function GrupoDetailDialogSection({
  detailQuery,
  removeMemberMutation,
  handleRemoveMember,
}: GrupoDetailDialogSectionProps) {
  const gestionadoEnAd = useGestionadoEnAd();

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">
        Miembros actuales
      </p>
      {(detailQuery.data?.members.length ?? 0) === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
          Este grupo todavía no tiene usuarios asignados.
        </div>
      ) : (
        <div className="max-h-48 divide-y overflow-y-auto rounded-md border">
          {detailQuery.data?.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{member.fullName}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {member.username}
                  {member.email ? ` · ${member.email}` : ""}
                </p>
              </div>
              {!gestionadoEnAd && (
                <ActionIconButton
                  label="Quitar del grupo"
                  icon={<UserMinus className="size-4" />}
                  destructive
                  disabled={removeMemberMutation.isPending}
                  onClick={() => handleRemoveMember(member.id)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
