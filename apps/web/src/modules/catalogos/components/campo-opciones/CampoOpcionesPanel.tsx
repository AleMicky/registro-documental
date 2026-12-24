import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  ErrorAlert,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCampoOpcionesMutations,
  useCampoOpcionesQuery,
} from "../../hooks/useCampoOpciones";
import type { CatCampoDocumentoItem } from "../../services/campos-documento.service";
import type { CampoOpcionItem } from "../../types/campo-opciones.types";
import { CampoAtributosEditor } from "./CampoAtributosEditor";
import { CampoOpcionForm } from "./CampoOpcionForm";

interface CampoOpcionesPanelProps {
  campo: CatCampoDocumentoItem;
  siteId: string;
}

/** Administra opciones, atributos y condiciones de un campo de selección. */
export function CampoOpcionesPanel({ campo, siteId }: CampoOpcionesPanelProps) {
  const query = useCampoOpcionesQuery(siteId);
  const { remove } = useCampoOpcionesMutations();
  const [editing, setEditing] = useState<CampoOpcionItem | null>(null);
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

  return (
    <div className="space-y-4">
      <CampoAtributosEditor campoId={campo.id} atributos={atributos} />
      <CampoOpcionForm
        key={editing?.id ?? "new"}
        campoId={campo.id}
        siteId={siteId}
        opcion={editing}
        atributos={atributos}
        todasOpciones={todas}
        onDone={() => setEditing(null)}
      />

      <div className="rounded-lg border border-border/70">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-8 text-xs">Código</TableHead>
              <TableHead className="h-8 text-xs">Valor</TableHead>
              {atributos.map((a) => (
                <TableHead key={a.id} className="h-8 text-xs">
                  {a.etiqueta}
                </TableHead>
              ))}
              <TableHead className="h-8 text-xs">Condición</TableHead>
              <TableHead className="h-8 text-right text-xs">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opciones.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={atributos.length + 4}
                  className="py-6 text-center text-xs text-muted-foreground"
                >
                  Todavía no hay opciones.
                </TableCell>
              </TableRow>
            )}
            {opciones.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-mono text-xs">{o.codigo}</TableCell>
                <TableCell className="text-xs">
                  {o.valor}{" "}
                  {!o.siteId && (
                    <Badge variant="outline" className="text-[10px]">
                      Global
                    </Badge>
                  )}
                </TableCell>
                {atributos.map((a) => (
                  <TableCell key={a.id} className="text-xs">
                    {o.atributos[a.id] ?? "—"}
                  </TableCell>
                ))}
                <TableCell className="text-xs text-muted-foreground">
                  {o.padres.map((p) => p.codigo).join(", ") || "Siempre"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <ActionIconButton
                      label={`Editar opción ${o.codigo}`}
                      icon={<Pencil className="size-3.5" />}
                      onClick={() => setEditing(o)}
                    />
                    <ActionIconButton
                      label={`Eliminar opción ${o.codigo}`}
                      icon={<Trash2 className="size-3.5" />}
                      destructive
                      onClick={() => setDeleting(o)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="¿Eliminar opción?"
        description={`Se eliminará "${deleting?.valor ?? ""}"${deleting?.siteId ? "" : " en todos los sitios"}, junto con las condiciones que dependen de ella.`}
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              if (editing?.id === deleting.id) setEditing(null);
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
