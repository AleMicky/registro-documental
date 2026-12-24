import { Plus, X } from "lucide-react";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCampoMetadatoFormDialogModel } from "@/modules/catalogos/hooks/campo-metadato-form-dialog/useCampoMetadatoFormDialogModel";

import { parseOpcion } from "@/modules/catalogos/schemas/campos-documento.schema";

interface CampoMetadatoFormDialogSectionProps {
  codeDraft: string;
  setCodeDraft: (value: string) => void;
  form: ReturnType<typeof useCampoMetadatoFormDialogModel>["form"];
  optionDraft: ReturnType<
    typeof useCampoMetadatoFormDialogModel
  >["optionDraft"];
  setOptionDraft: ReturnType<
    typeof useCampoMetadatoFormDialogModel
  >["setOptionDraft"];
  handleAddOption: ReturnType<
    typeof useCampoMetadatoFormDialogModel
  >["handleAddOption"];
  mutation: ReturnType<typeof useCampoMetadatoFormDialogModel>["mutation"];
  opciones: ReturnType<typeof useCampoMetadatoFormDialogModel>["opciones"];
  handleRemoveOption: ReturnType<
    typeof useCampoMetadatoFormDialogModel
  >["handleRemoveOption"];
}

export function CampoMetadatoFormDialogSection({
  form,
  codeDraft,
  setCodeDraft,
  optionDraft,
  setOptionDraft,
  handleAddOption,
  mutation,
  opciones,
  handleRemoveOption,
}: CampoMetadatoFormDialogSectionProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    handleAddOption();
  };

  return (
    <FormField
      label="Opciones disponibles"
      required
      error={form.formState.errors.opciones?.message}
    >
      <div className="space-y-2">
        <div className="flex gap-2">
          <Input
            className="h-8 w-28 shrink-0 font-mono text-xs"
            placeholder="Código"
            aria-label="Código de la opción"
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={mutation.isPending}
          />
          <Input
            className="h-8 min-w-0 text-xs"
            placeholder="Valor"
            aria-label="Valor de la opción"
            value={optionDraft}
            onChange={(e) => setOptionDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={mutation.isPending}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={handleAddOption}
            disabled={
              mutation.isPending || !codeDraft.trim() || !optionDraft.trim()
            }
          >
            <Plus className="size-3.5" />
            Agregar
          </Button>
        </div>
        {opciones.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {opciones.map((opt) => (
              <Badge
                key={opt}
                variant="secondary"
                className="gap-1 py-0.5 pr-1 pl-2 text-[11px]"
              >
                <span>{parseOpcion(opt).label}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveOption(opt)}
                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                  aria-label={`Quitar ${parseOpcion(opt).label}`}
                >
                  <X className="size-2.5" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </FormField>
  );
}
