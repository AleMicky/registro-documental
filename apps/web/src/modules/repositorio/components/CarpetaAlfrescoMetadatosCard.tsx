import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Save, Tags } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  CampoMetadatoFormDialog,
  type CatCampoDocumentoItem,
  useCamposDocumentoQuery,
} from "@/modules/catalogos";
import { useUpdateCarpetaAlfrescoMetadatosMutation } from "../hooks/useCarpetaMetadatos";
import {
  type CarpetaAlfrescoMetadatosFormValues,
  carpetaAlfrescoMetadatosSchema,
} from "../schemas/carpeta-metadatos.schema";
import type { CarpetaAlfrescoMetadatos } from "../types/carpeta-metadatos.types";
import { CarpetaAlfrescoAspectFields } from "./CarpetaAlfrescoAspectFields";

function buildParamValues(
  props: Record<string, unknown>,
  camposCarpeta: CatCampoDocumentoItem[],
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const campo of camposCarpeta) {
    const val = props[campo.alfrescoPropiedad];
    result[campo.alfrescoPropiedad] =
      typeof val === "string" || typeof val === "number" ? String(val) : "";
  }
  return result;
}

function extractExtraProps(
  props: Record<string, unknown>,
  managedKeys: Set<string>,
): Array<{ key: string; value: string }> {
  return Object.entries(props)
    .filter(
      ([k, v]) =>
        !managedKeys.has(k) &&
        !k.startsWith("cm:") &&
        !k.startsWith("sys:") &&
        !k.startsWith("app:") &&
        (typeof v === "string" ||
          typeof v === "number" ||
          typeof v === "boolean"),
    )
    .map(([key, value]) => ({ key, value: String(value) }));
}

interface CarpetaAlfrescoMetadatosFormProps {
  alfresco: CarpetaAlfrescoMetadatos;
  camposCarpeta: CatCampoDocumentoItem[];
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
}

function CarpetaAlfrescoMetadatosForm({
  alfresco,
  camposCarpeta,
  onEditCampo,
}: CarpetaAlfrescoMetadatosFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const updateMutation = useUpdateCarpetaAlfrescoMetadatosMutation();

  const managedKeys = new Set([
    "cm:title",
    "cm:description",
    ...camposCarpeta.map((c) => c.alfrescoPropiedad),
  ]);

  const hasExpedienteAspect = alfresco.aspectNames.includes(
    alfresco.aspectoExpediente,
  );

  const form = useForm<CarpetaAlfrescoMetadatosFormValues>({
    resolver: zodResolver(carpetaAlfrescoMetadatosSchema),
    defaultValues: {
      title: alfresco.title ?? "",
      description: alfresco.description ?? "",
      aplicarAspectoExpediente: hasExpedienteAspect,
      propiedadesParametrizadas: buildParamValues(
        alfresco.properties,
        camposCarpeta,
      ),
      propiedadesExtra: extractExtraProps(alfresco.properties, managedKeys),
    },
  });

  useTrackUnsavedChanges(form.formState.isDirty);

  const onSubmit = (values: CarpetaAlfrescoMetadatosFormValues) => {
    setSubmitError(null);

    const properties: Record<string, unknown> = {};
    if (values.aplicarAspectoExpediente) {
      for (const [key, val] of Object.entries(
        values.propiedadesParametrizadas,
      )) {
        const trimmed = val.trim();
        if (trimmed) properties[key] = trimmed;
      }
    }

    for (const row of values.propiedadesExtra) {
      properties[row.key] = row.value;
    }

    updateMutation.mutate(
      {
        nodeId: alfresco.nodeId,
        payload: {
          title: values.title,
          description: values.description,
          aspectNames: values.aplicarAspectoExpediente
            ? [alfresco.aspectoExpediente]
            : undefined,
          properties:
            Object.keys(properties).length > 0 ? properties : undefined,
        },
      },
      {
        onSuccess: () => {
          form.reset(values);
          toast.success(
            "Datos de la carpeta actualizados",
            `Se guardaron los datos de "${alfresco.name}".`,
          );
        },
        onError: (err) => setSubmitError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {submitError && <ErrorAlert message={submitError} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Título"
          htmlFor="meta-alfresco-title"
          error={form.formState.errors.title?.message}
        >
          <Input
            id="meta-alfresco-title"
            className="h-8.5 text-xs"
            placeholder="Nombre descriptivo de la carpeta"
            disabled={updateMutation.isPending}
            {...form.register("title")}
          />
        </FormField>

        <FormField
          label="Descripción"
          htmlFor="meta-alfresco-desc"
          error={form.formState.errors.description?.message}
        >
          <Input
            id="meta-alfresco-desc"
            className="h-8.5 text-xs"
            placeholder="Descripción de la carpeta"
            disabled={updateMutation.isPending}
            {...form.register("description")}
          />
        </FormField>
      </div>

      <CarpetaAlfrescoAspectFields
        form={form}
        camposCarpeta={camposCarpeta}
        disabled={updateMutation.isPending}
        onEditCampo={onEditCampo}
      />

      <div className="flex justify-end pt-1">
        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Guardar datos de la carpeta
        </Button>
      </div>
    </form>
  );
}

interface CarpetaAlfrescoMetadatosCardProps {
  siteId: string;
  alfresco: CarpetaAlfrescoMetadatos;
}

export function CarpetaAlfrescoMetadatosCard({
  siteId,
  alfresco,
}: CarpetaAlfrescoMetadatosCardProps) {
  const [newFieldOpen, setNewFieldOpen] = useState(false);
  const [editCampo, setEditCampo] = useState<CatCampoDocumentoItem | null>(
    null,
  );
  const camposCarpetaQuery = useCamposDocumentoQuery(
    true,
    true,
    "CARPETA",
    siteId,
  );

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tags className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Datos de la carpeta
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-[11px]"
              onClick={() => setNewFieldOpen(true)}
            >
              <Plus className="size-3" />
              Nuevo campo
            </Button>
          </div>
        </div>
        <CardDescription className="text-xs">
          Título, descripción y demás datos que identifican a esta carpeta.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {camposCarpetaQuery.isLoading ? (
          <Skeleton className="h-44 w-full rounded-lg" />
        ) : camposCarpetaQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(camposCarpetaQuery.error)} />
        ) : (
          <CarpetaAlfrescoMetadatosForm
            key={`alf-form-${alfresco.nodeId}-${alfresco.modifiedAt ?? ""}-${camposCarpetaQuery.data?.length ?? 0}`}
            alfresco={alfresco}
            camposCarpeta={camposCarpetaQuery.data ?? []}
            onEditCampo={setEditCampo}
          />
        )}
      </CardContent>

      <CampoMetadatoFormDialog
        open={newFieldOpen}
        defaultAmbito="CARPETA"
        lockAmbito
        siteId={siteId}
        onClose={() => setNewFieldOpen(false)}
      />

      {editCampo && (
        <CampoMetadatoFormDialog
          key={editCampo.id}
          open
          campo={editCampo}
          onClose={() => setEditCampo(null)}
        />
      )}
    </Card>
  );
}
