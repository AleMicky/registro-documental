import { FileType, GitBranch, Layers, Tags } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  EspecialidadesTab,
  EtapasTab,
  PalabrasClaveTab,
  TiposDocumentalesTab,
} from "@/modules/catalogos";

type SitioCatalogoSection = "tipos" | "especialidades" | "etapas" | "palabras";

interface SitioCatalogosTabProps {
  siteId: string;
}

const SECTIONS: Array<{
  id: SitioCatalogoSection;
  label: string;
  icon: typeof FileType;
}> = [
  { id: "tipos", label: "Tipos y Retención", icon: FileType },
  { id: "especialidades", label: "Especialidades", icon: Layers },
  { id: "etapas", label: "Etapas", icon: GitBranch },
  { id: "palabras", label: "Palabras Clave", icon: Tags },
];

export function SitioCatalogosTab({ siteId }: SitioCatalogosTabProps) {
  const [section, setSection] = useState<SitioCatalogoSection>("tipos");

  return (
    <div className="min-w-0 space-y-3">
      <div className="overflow-x-auto pb-0.5">
        <div className="inline-flex w-max items-center gap-1 rounded-lg bg-muted/70 p-1">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {section === "tipos" && <TiposDocumentalesTab siteId={siteId} />}
      {section === "especialidades" && <EspecialidadesTab siteId={siteId} />}
      {section === "etapas" && <EtapasTab siteId={siteId} />}
      {section === "palabras" && <PalabrasClaveTab siteId={siteId} />}
    </div>
  );
}
