import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useEspecialidadesQuery } from "@/modules/catalogos/hooks/useEspecialidades";
import { useEtapasQuery } from "@/modules/catalogos/hooks/useEtapas";
import { usePalabrasClaveQuery } from "@/modules/catalogos/hooks/usePalabrasClave";
import type { DocumentoFichaFormValues } from "../../schemas";
import { previewCodigoDocumental } from "../../services/codificacion.service";
import { NONE_VALUE } from "./documento-form.constants";

interface DocumentoMetadatosCoraniSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  isSubmitting: boolean;
  proyectoCodigo?: string;
  tipoDocumentalCodigo?: string;
}

export function DocumentoMetadatosCoraniSection({
  form,
  isSubmitting,
  proyectoCodigo,
  tipoDocumentalCodigo,
}: DocumentoMetadatosCoraniSectionProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const especialidadesQuery = useEspecialidadesQuery(true);
  const etapasQuery = useEtapasQuery(true);
  const palabrasQuery = usePalabrasClaveQuery(true);

  const etapaCodigo = useWatch({ control: form.control, name: "etapaCodigo" });
  const especialidadCodigo = useWatch({
    control: form.control,
    name: "especialidadCodigo",
  });
  const fechaNoIdentificada = useWatch({
    control: form.control,
    name: "fechaNoIdentificada",
  });
  const selectedKeywords =
    useWatch({ control: form.control, name: "palabrasClave" }) ?? [];

  const canPreviewCoraniCode = Boolean(
    proyectoCodigo &&
      tipoDocumentalCodigo &&
      etapaCodigo &&
      etapaCodigo !== NONE_VALUE &&
      especialidadCodigo &&
      especialidadCodigo !== NONE_VALUE,
  );

  const handlePreviewCode = async () => {
    if (!canPreviewCoraniCode || !proyectoCodigo || !tipoDocumentalCodigo) {
      return;
    }
    setIsGenerating(true);
    try {
      const res = await previewCodigoDocumental({
        proyectoCodigo,
        etapaCodigo: etapaCodigo ?? "",
        especialidadCodigo: especialidadCodigo ?? "",
        tipoDocumentalCodigo,
      });
      form.setValue("codigo", res.codigoCompleto, { shouldDirty: true });
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleKeyword = (term: string) => {
    const next = selectedKeywords.includes(term)
      ? selectedKeywords.filter((k) => k !== term)
      : [...selectedKeywords, term];
    form.setValue("palabrasClave", next, { shouldDirty: true });
  };

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-sm font-semibold">
          Metadatos Técnicos ENDE CORANI (Norma Documental)
        </CardTitle>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 gap-1 text-xs"
          disabled={!canPreviewCoraniCode || isGenerating || isSubmitting}
          onClick={handlePreviewCode}
        >
          <Sparkles className="size-3.5" />
          Sugerir EC-PRY-...
        </Button>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Etapa del proyecto">
            <Controller
              control={form.control}
              name="etapaCodigo"
              render={({ field }) => (
                <Select
                  value={field.value || NONE_VALUE}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seleccionar etapa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin especificar</SelectItem>
                    {(etapasQuery.data ?? []).map((etapa) => (
                      <SelectItem key={etapa.id} value={etapa.codigo}>
                        {etapa.codigo} — {etapa.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Especialidad técnica">
            <Controller
              control={form.control}
              name="especialidadCodigo"
              render={({ field }) => (
                <Select
                  value={field.value || NONE_VALUE}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seleccionar especialidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin especificar</SelectItem>
                    {(especialidadesQuery.data ?? []).map((esp) => (
                      <SelectItem key={esp.id} value={esp.codigo}>
                        {esp.codigo} — {esp.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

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

          <FormField
            label="Revisó (separados por coma)"
            htmlFor="doc-reviso"
          >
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
          <FormField
            label="Evidencia de aprobación"
            htmlFor="doc-evidencia"
          >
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground">
              Palabras clave ({selectedKeywords.length} seleccionadas — rec. 3 a 8)
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(palabrasQuery.data ?? []).map((kw) => {
              const active = selectedKeywords.includes(kw.nombreNormalizado);
              return (
                <button
                  key={kw.id}
                  type="button"
                  onClick={() => toggleKeyword(kw.nombreNormalizado)}
                  disabled={isSubmitting}
                >
                  <Badge
                    variant={active ? "default" : "outline"}
                    className="cursor-pointer text-[11px]"
                  >
                    {kw.nombreNormalizado}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
