import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CatCampoDocumentoItem } from "@/modules/catalogos";

interface CarpetaCamposAgregarProps {
  campos: CatCampoDocumentoItem[];
  disabled: boolean;
  onAdd: (clave: string) => void;
}

export function CarpetaCamposAgregar({
  campos,
  disabled,
  onAdd,
}: CarpetaCamposAgregarProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled || campos.length === 0}
        >
          <Plus className="size-3.5" />
          Agregar campo existente
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
        {campos.map((campo) => (
          <DropdownMenuItem
            key={campo.id}
            className="text-xs"
            onSelect={() => onAdd(campo.clave)}
          >
            {campo.etiqueta}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
