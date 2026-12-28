import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCampoOpcionesMutations,
  useCampoOpcionesQuery,
} from "../../hooks/useCampoOpciones";
import type { CatCampoDocumentoItem } from "../../services/campos-documento.service";
import type { CampoOpcionItem } from "../../types/campo-opciones.types";
import { CampoOpcionForm } from "./CampoOpcionForm";

interface CampoOpcionesPanelProps {
  campo: CatCampoDocumentoItem;
  siteId: string;
}

/** Administra los valores de un campo de selección. */
export function CampoOpcionesPanel({ campo, siteId }: CampoOpcionesPanelProps) {
  const query = useCampoOpcionesQuery(siteId);
  const { remove } = useCampoOpcionesMutations();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<CampoOpcionItem | null>(null);

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-lg" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  const todas = query.data?.opciones ?? [];
  const opciones = todas.filter((o) => o.campoId === campo.id);
  const atributos = (query.data?.atributos ?? []).filter(
    (a) => a.campoId === campo.id,
  );
  const term = search.trim().toLowerCase();
  const visibles = opciones.filter((o) =>
    `${o.codigo} ${o.valor}`.toLowerCase().includes(term),
  );

  return (
    <div className="space-y-4">
      <CampoOpcionForm
        campoId={campo.id}
        siteId={siteId}
        atributos={atributos}
      />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground tabular-nums">
            {opciones.length} valor(es)
          </p>
          {opciones.length > 6 && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar valor..."
            />
          )}
        </div>

        <ul className="divide-y divide-border/70 overflow-hidden rounded-lg border border-border/70">
          {visibles.length === 0 && (
            <li className="px-3 py-8 text-center text-xs text-muted-foreground">
              {opciones.length === 0
                ? "Todavía no hay valores. Escriba el primero arriba."
                : "Ningún valor coincide."}
            </li>
          )}
          {visibles.map((o) => (
            <li key={o.id}>
              {o.id === editingId ? (
                <CampoOpcionForm
                  campoId={campo.id}
                  siteId={siteId}
                  opcion={o}
                  atributos={atributos}
                  onDone={() => setEditingId(null)}
                />
              ) : (
                <div className="flex items-center gap-2 px-3 py-2 hover:bg-muted/40">
                  <span className="w-24 shrink-0 font-mono text-xs break-all text-muted-foreground">
                    {o.codigo}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm break-words">
                      {o.valor}
                      {!o.siteId && (
                        <Badge variant="outline" className="ml-2 text-[11px]">
                          Global
                        </Badge>
                      )}
                    </p>
                    {atributos
                      .filter((a) => o.atributos[a.id])
                      .map((a) => (
                        <p
                          key={a.id}
                          className="text-[11px] break-words text-muted-foreground"
                        >
                          {a.etiqueta}: {o.atributos[a.id]}
                        </p>
                      ))}
                  </div>
                  <ActionIconButton
                    label={`Editar ${o.valor}`}
                    icon={<Pencil className="size-3.5" />}
                    onClick={() => setEditingId(o.id)}
                  />
                  <ActionIconButton
                    label={`Eliminar ${o.valor}`}
                    icon={<Trash2 className="size-3.5" />}
                    destructive
                    onClick={() => setDeleting(o)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="¿Eliminar valor?"
        description={`Se eliminará "${deleting?.valor ?? ""}"${deleting?.siteId ? "" : " en todos los sitios"}, junto con las condiciones que dependen de ella.`}
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
            },
            onError: (err) => {
              setDeleting(null);
              toast.error(getApiErrorMessage(err));
            },
          });
        }}
      />
    </div>
  );
}
