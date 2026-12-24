import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { FormField } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useValoresCondiciones } from "../../hooks/useValoresCondiciones";
import type { DocumentoFichaFormValues } from "../../schemas";
import { DocumentoCampoOpciones } from "./DocumentoCampoOpciones";
import { NONE_VALUE } from "./documento-form.constants";

interface DocumentoMetadatosCoraniSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  isSubmitting: boolean;
  siteId?: string;
}

export function DocumentoMetadatosCoraniSection({
  form,
  isSubmitting,
  siteId,
}: DocumentoMetadatosCoraniSectionProps) {
  const valores = useValoresCondiciones(form);
  const fechaNoIdentificada = useWatch({
    control: form.control,
    name: "fechaNoIdentificada",
  });

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-sm font-semibold">
          Metadatos Técnicos (Norma Documental)
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Controller
            control={form.control}
            name="etapaCodigo"
            render={({ field }) => (
              <DocumentoCampoOpciones
                clave="etapaCodigo"
                value={field.value === NONE_VALUE ? "" : (field.value ?? "")}
                onChange={(value) => field.onChange(value || NONE_VALUE)}
                valores={valores}
                disabled={isSubmitting}
                siteId={siteId}
              />
            )}
          />

          <Controller
            control={form.control}
            name="especialidadCodigo"
            render={({ field }) => (
              <DocumentoCampoOpciones
                clave="especialidadCodigo"
                value={field.value === NONE_VALUE ? "" : (field.value ?? "")}
                onChange={(value) => field.onChange(value || NONE_VALUE)}
                valores={valores}
                disabled={isSubmitting}
                siteId={siteId}
              />
            )}
          />

          <FormField
            label="Código de origen (histórico)"
            htmlFor="doc-codigo-origen"
          >
            <Input
              id="doc-codigo-origen"
              className="h-8 text-xs"
              placeholder="Opcional si es histórico"
              disabled={isSubmitting}
              {...form.register("codigoOrigen")}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 items-end">
          <FormField label="Fecha del documento" htmlFor="doc-fecha">
            <Input
              id="doc-fecha"
              type="date"
              className="h-8 text-xs"
              disabled={isSubmitting || Boolean(fechaNoIdentificada)}
              {...form.register("fechaDocumento")}
            />
          </FormField>

          <label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border/70 px-2.5 text-xs">
            <Controller
              control={form.control}
              name="fechaNoIdentificada"
              render={({ field }) => (
                <Switch
                  checked={Boolean(field.value)}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            <span>Fecha no identificada</span>
          </label>

          <FormField label="Responsable / Custodio" htmlFor="doc-responsable">
            <Input
              id="doc-responsable"
              className="h-8 text-xs"
              placeholder="Ej. GPP / Custodio"
              disabled={isSubmitting}
              {...form.register("responsable")}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Elaboró (autor / consultora)" htmlFor="doc-elaboro">
            <Input
              id="doc-elaboro"
              className="h-8 text-xs"
              placeholder="Ej. Juan Pérez / Consultora"
              disabled={isSubmitting}
              {...form.register("elaboro")}
            />
          </FormField>

          <FormField label="Revisó (separados por coma)" htmlFor="doc-reviso">
            <Input
              id="doc-reviso"
              className="h-8 text-xs"
              placeholder="Ej. María López, Carlos Díaz"
              disabled={isSubmitting}
              {...form.register("revisoTexto")}
            />
          </FormField>

          <FormField label="Aprobó (autoridad)" htmlFor="doc-aprobo">
            <Input
              id="doc-aprobo"
              className="h-8 text-xs"
              placeholder="Solo si existe aprobación formal"
              disabled={isSubmitting}
              {...form.register("aprobo")}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Evidencia de aprobación" htmlFor="doc-evidencia">
            <Input
              id="doc-evidencia"
              className="h-8 text-xs"
              placeholder="Acta, resolución o referencia verificable"
              disabled={isSubmitting}
              {...form.register("evidenciaAprobacion")}
            />
          </FormField>

          <FormField
            label="Proyectos relacionados (códigos por coma)"
            htmlFor="doc-pry-rel"
          >
            <Input
              id="doc-pry-rel"
              className="h-8 text-xs"
              placeholder="Ej. PRY-002, PRY-005"
              disabled={isSubmitting}
              {...form.register("proyectosRelacionadosTexto")}
            />
          </FormField>
        </div>

        <Controller
          control={form.control}
          name="palabrasClave"
          render={({ field }) => (
            <DocumentoCampoOpciones
              clave="palabrasClave"
              value={(field.value ?? []).join(", ")}
              onChange={(value) =>
                field.onChange(value ? value.split(", ") : [])
              }
              valores={valores}
              disabled={isSubmitting}
              siteId={siteId}
            />
          )}
        />
      </CardContent>
    </Card>
  );
}
