import { BookOpen, Link2, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CamposDocumentoTab } from "@/modules/catalogos";
import { DiccionarioAlfrescoPanel } from "./DiccionarioAlfrescoPanel";
import { EnlacesCompartidosPanel } from "./EnlacesCompartidosPanel";

type SubSection = "campos" | "diccionario" | "enlaces";

export function ModelosYRecursosTab() {
  const [section, setSection] = useState<SubSection>("campos");

  const tabs: Array<{ id: SubSection; label: string; icon: typeof BookOpen }> = [
    { id: "campos", label: "Campos y Metadatos", icon: SlidersHorizontal },
    { id: "diccionario", label: "Diccionario", icon: BookOpen },
    { id: "enlaces", label: "Enlaces Compartidos", icon: Link2 },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-muted/70 p-1 w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                section === tab.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {section === "campos" && <CamposDocumentoTab />}
      {section === "diccionario" && <DiccionarioAlfrescoPanel />}
      {section === "enlaces" && <EnlacesCompartidosPanel />}
    </div>
  );
}
