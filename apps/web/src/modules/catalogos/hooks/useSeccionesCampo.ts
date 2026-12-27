import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSeccionCampo,
  deleteSeccionCampo,
  listSeccionesCampo,
  updateSeccionCampo,
} from "@/modules/catalogos/services/secciones-campo.service";
import { seccionesCampoKeys } from "./catalogos.keys";
import { camposDocumentoKeys } from "./useCamposDocumento";

export function useSeccionesCampoQuery(siteId: string) {
  return useQuery({
    queryKey: seccionesCampoKeys.list(siteId),
    queryFn: () => listSeccionesCampo(siteId),
  });
}

export function useSeccionesCampoMutations() {
  const qc = useQueryClient();
  // Renombrar o eliminar una sección cambia también los campos que la usan.
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: seccionesCampoKeys.all }),
      qc.invalidateQueries({ queryKey: camposDocumentoKeys.all }),
    ]);

  return {
    create: useMutation({ mutationFn: createSeccionCampo, onSuccess }),
    update: useMutation({
      mutationFn: ({ id, nombre }: { id: string; nombre: string }) =>
        updateSeccionCampo(id, nombre),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: deleteSeccionCampo, onSuccess }),
  };
}
