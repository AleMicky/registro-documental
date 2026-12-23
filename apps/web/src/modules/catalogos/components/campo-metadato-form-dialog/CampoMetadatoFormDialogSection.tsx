import { Plus, X } from "lucide-react";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCampoMetadatoFormDialogModel } from "@/modules/catalogos/hooks/campo-metadato-form-dialog/useCampoMetadatoFormDialogModel";

interface CampoMetadatoFormDialogSectionProps {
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
  create: ReturnType<typeof useCampoMetadatoFormDialogModel>["create"];
  opciones: ReturnType<typeof useCampoMetadatoFormDialogModel>["opciones"];
  handleRemoveOption: ReturnType<
    typeof useCampoMetadatoFormDialogModel
  >["handleRemoveOption"];
}

export function CampoMetadatoFormDialogSection({
  form,
  optionDraft,
  setOptionDraft,
  handleAddOption,
  create,
  opciones,
  handleRemoveOption,
}: CampoMetadatoFormDialogSectionProps) {
  return (
    <FormField
      label="Opciones disponibles"
      required
      error={form.formState.errors.opciones?.message}
    >
      <div className="space-y-2">
        <div className="flex gap-2">
          <Input
            className="h-8 text-xs"
            placeholder="Escribe una opción y presiona Agregar"
            value={optionDraft}
            onChange={(e) => setOptionDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddOption();
              }
            }}
            disabled={create.isPending}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={handleAddOption}
            disabled={create.isPending || !optionDraft.trim()}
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
                <span>{opt}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveOption(opt)}
                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                  aria-label={`Quitar ${opt}`}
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
