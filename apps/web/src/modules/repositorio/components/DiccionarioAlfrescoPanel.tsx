import { BookOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ErrorAlert, SearchInput } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  useDictionaryAspectsQuery,
  useDictionaryTypesQuery,
} from "../hooks/useDiccionario";

export function DiccionarioAlfrescoPanel() {
  const [kind, setKind] = useState<"aspects" | "types">("aspects");
  const [search, setSearch] = useState("");

  const aspectsQuery = useDictionaryAspectsQuery(kind === "aspects");
  const typesQuery = useDictionaryTypesQuery(kind === "types");

  const activeQuery = kind === "aspects" ? aspectsQuery : typesQuery;

  const filtered = useMemo(() => {
    const list = activeQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list.slice(0, 60);
    return list
      .filter(
        (item) =>
          item.id.toLowerCase().includes(term) ||
          (item.title ?? "").toLowerCase().includes(term),
      )
      .slice(0, 60);
  }, [activeQuery.data, search]);

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
        <div>
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
            <BookOpen className="size-4 text-primary" />
            Diccionario de Datos Activo (Alfresco)
          </CardTitle>
          <CardDescription className="text-xs">
            Consulta los aspectos y tipos cargados en tiempo real (ej. ende:*, cm:*).
          </CardDescription>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-muted/70 p-0.5">
          <button
            type="button"
            onClick={() => setKind("aspects")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium",
              kind === "aspects"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground",
            )}
          >
            Aspectos
          </button>
          <button
            type="button"
            onClick={() => setKind("types")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium",
              kind === "types"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground",
            )}
          >
            Tipos
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filtrar por prefijo o nombre (ej. ende:, cm:titled)..."
        />

        {activeQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : activeQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(activeQuery.error)} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<BookOpen />}
            title="Sin resultados"
            description="No se encontraron clases del diccionario con ese filtro."
          />
        ) : (
          <div className="divide-y divide-border/70 rounded-lg border border-border/80">
            {filtered.map((cls) => (
              <div key={cls.id} className="space-y-1.5 px-3 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-foreground">
                    {cls.id}
                  </span>
                  {cls.title && (
                    <span className="text-muted-foreground">{cls.title}</span>
                  )}
                  {cls.parentId && (
                    <Badge variant="outline" className="h-4 font-mono text-[11px]">
                      hereda: {cls.parentId}
                    </Badge>
                  )}
                </div>
                {cls.properties.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {cls.properties.slice(0, 12).map((prop) => (
                      <Badge
                        key={prop.id}
                        variant="secondary"
                        className="h-4 font-mono text-[11px] font-normal"
                      >
                        {prop.id}
                      </Badge>
                    ))}
                    {cls.properties.length > 12 && (
                      <Badge variant="outline" className="h-4 text-[11px]">
                        +{cls.properties.length - 12} más
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
