import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, RefreshCw } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { ActionIconButton, ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
  useCamposDocumentoMutations,
  useCamposDocumentoQuery,
} from "../hooks/useCamposDocumento";
import {
  type CreateCampoDocumentoFormValues,
  createCampoDocumentoSchema,
} from "../schemas/campos-documento.schema";
import {
  COMPACT_TABLE_CLASS,
  CatalogStatusBadge,
  CompactCatalogCard,
} from "./CatalogosUi";

export function CamposDocumentoTab() {
  const query = useCamposDocumentoQuery(false);
  const { create, update, syncAlfresco } = useCamposDocumentoMutations();

  const form = useForm<CreateCampoDocumentoFormValues>({
    resolver: zodResolver(createCampoDocumentoSchema),
    defaultValues: {
      clave: "",
      etiqueta: "",
      alfrescoPropiedad: "",
      ambito: "DOCUMENTO",
      tipoControl: "TEXTO",
      catalogoFuente: "",
    },
  });

  const onSubmit = (values: CreateCampoDocumentoFormValues) => {
    create.mutate(
      {
        clave: values.clave,
        etiqueta: values.etiqueta,
        alfrescoPropiedad: values.alfrescoPropiedad,
        ambito: values.ambito,
        tipoControl: values.tipoControl,
        catalogoFuente: values.catalogoFuente || null,
      },
      {
        onSuccess: (created) => {
          if (created.alfrescoSync?.synced) {
            toast.success(
              "Campo creado y sincronizado con Alfresco",
              created.alfrescoSync.message,
            );
          } else {
            toast.success(
              "Campo de metadatos creado",
              created.alfrescoSync?.message ??
                `${values.etiqueta} (${values.alfrescoPropiedad})`,
            );
          }
          form.reset();
        },
      },
    );
  };

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  return (
    <CompactCatalogCard
      toolbar={
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-foreground">
            Campos y Metadatos (Documento y Carpeta)
          </p>
          <p className="text-[11px] text-muted-foreground">
            Catálogo parametrizable de campos mapeados a propiedades de Alfresco
            (ende:* / cm:*). Define qué campos existen en Repositorio y
            Documentos.
          </p>
        </div>
      }
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-2.5 border-b border-border/70 p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1.2fr_120px_130px_auto]"
        noValidate
      >
        <FormField
          label="Clave"
          htmlFor="campo-clave"
          required
          error={form.formState.errors.clave?.message}
        >
          <Input
            id="campo-clave"
            className="h-8 font-mono text-xs"
            placeholder="codigoContrato"
            disabled={create.isPending}
            {...form.register("clave")}
          />
        </FormField>

        <FormField
          label="Etiqueta"
          htmlFor="campo-etiqueta"
          required
          error={form.formState.errors.etiqueta?.message}
        >
          <Input
            id="campo-etiqueta"
            className="h-8 text-xs"
            placeholder="Código de contrato"
            disabled={create.isPending}
            {...form.register("etiqueta")}
          />
        </FormField>

        <FormField
          label="Propiedad Alfresco"
          htmlFor="campo-alfresco"
          required
          error={form.formState.errors.alfrescoPropiedad?.message}
        >
          <Input
            id="campo-alfresco"
            className="h-8 font-mono text-xs"
            placeholder="ende:codigoContrato"
            disabled={create.isPending}
            {...form.register("alfrescoPropiedad")}
          />
        </FormField>

        <FormField label="Ámbito">
          <Controller
            control={form.control}
            name="ambito"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={create.isPending}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DOCUMENTO">Documento</SelectItem>
                  <SelectItem value="CARPETA">Carpeta</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField label="Control">
          <Controller
            control={form.control}
            name="tipoControl"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={create.isPending}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TEXTO">Texto</SelectItem>
                  <SelectItem value="TEXTAREA">Texto largo</SelectItem>
                  <SelectItem value="FECHA">Fecha</SelectItem>
                  <SelectItem value="LISTA">Lista</SelectItem>
                  <SelectItem value="SELECT_CATALOGO">Catálogo</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <div className="flex items-end">
          <Button
            type="submit"
            size="sm"
            className="h-8 gap-1 text-xs"
            disabled={create.isPending}
          >
            <Plus className="size-3.5" />
            Agregar
          </Button>
        </div>
      </form>

      {create.isError && (
        <div className="p-3 pb-0">
          <ErrorAlert message={getApiErrorMessage(create.error)} />
        </div>
      )}

      <div className="overflow-x-auto">
        <Table className={COMPACT_TABLE_CLASS}>
          <TableHeader>
            <TableRow>
              <TableHead>Ámbito</TableHead>
              <TableHead>Clave</TableHead>
              <TableHead>Etiqueta</TableHead>
              <TableHead>Propiedad Alfresco</TableHead>
              <TableHead>Control</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(query.data ?? []).map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Badge
                    variant={item.ambito === "CARPETA" ? "secondary" : "outline"}
                    className="h-5 text-[10px]"
                  >
                    {item.ambito}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{item.clave}</TableCell>
                <TableCell className="text-xs font-medium">
                  {item.etiqueta}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {item.alfrescoPropiedad}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {item.tipoControl}
                </TableCell>
                <TableCell>
                  <CatalogStatusBadge active={item.activo} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    {!item.esSistema && (
                      <ActionIconButton
                        label="Sincronizar con Alfresco CMM"
                        icon={<RefreshCw className="size-3.5" />}
                        disabled={syncAlfresco.isPending}
                        onClick={() =>
                          syncAlfresco.mutate(item.id, {
                            onSuccess: (res) => {
                              if (res.synced) {
                                toast.success(
                                  "Sincronizado con Alfresco",
                                  res.message,
                                );
                              } else {
                                toast.error("Aviso de sincronización", res.message);
                              }
                            },
                            onError: (err) =>
                              toast.error(
                                "Error al sincronizar",
                                getApiErrorMessage(err),
                              ),
                          })
                        }
                      />
                    )}
                    <Switch
                      checked={item.activo}
                      onCheckedChange={(checked) =>
                        update.mutate({
                          id: item.id,
                          payload: { activo: checked },
                        })
                      }
                      disabled={update.isPending}
                      aria-label={`Activar ${item.etiqueta}`}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </CompactCatalogCard>
  );
}
