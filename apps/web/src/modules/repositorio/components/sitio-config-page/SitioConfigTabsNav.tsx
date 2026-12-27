import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type SitioTabValue,
  TAB_GROUPS,
} from "@/modules/repositorio/components/sitio-config-page/SitioConfigPage.shared";

interface SitioConfigTabsNavProps {
  activeTab: SitioTabValue;
  totalMiembros: number;
}

export function SitioConfigTabsNav({
  activeTab,
  totalMiembros,
}: SitioConfigTabsNavProps) {
  const activeItem = TAB_GROUPS.flatMap((group) => group.items).find(
    (item) => item.value === activeTab,
  );

  return (
    <div className="min-w-0 space-y-2">
      <div className="overflow-x-auto">
        <TabsList>
          {TAB_GROUPS.flatMap((group) => group.items).map(
            ({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="focus-visible:ring-0 focus-visible:outline-none"
              >
                <Icon />
                {label}
                {value === "miembros" && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {totalMiembros}
                  </span>
                )}
              </TabsTrigger>
            ),
          )}
        </TabsList>
      </div>
      <p className="px-0.5 text-xs text-muted-foreground">
        {activeItem?.description}
      </p>
    </div>
  );
}
