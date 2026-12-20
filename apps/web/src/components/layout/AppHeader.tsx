import { Home, Moon, Search, Sun } from "lucide-react";
import { Fragment, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { APP_HORIZONTAL_PADDING } from "@/components/common";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { useUiStore } from "@/store";

const routeLabels: Record<string, string> = {
  expedientes: "Expedientes",
  documentos: "Documentos",
  buscar: "Búsqueda global",
  perfil: "Mi perfil",
  repositorio: "Repositorio",
  catalogos: "Catálogos",
  seguridad: "Seguridad",
  auditoria: "Auditoría",
};

export function AppHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  const segments = pathname.split("/").filter(Boolean);
  const isSearchPage = pathname === "/buscar";

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        navigate("/buscar");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 md:rounded-t-xl",
        APP_HORIZONTAL_PADDING,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <SidebarTrigger className="-ml-1 size-8 rounded-lg text-muted-foreground hover:text-foreground" />
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            Alternar menú lateral (Ctrl+B)
          </TooltipContent>
        </Tooltip>

        <Separator
          orientation="vertical"
          className="mr-1 data-[orientation=vertical]:h-4"
        />

        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem className="shrink-0">
              {segments.length === 0 ? (
                <BreadcrumbPage className="inline-flex items-center gap-1.5 font-medium">
                  <Home className="size-3.5 text-muted-foreground" />
                  <span>Panel principal</span>
                </BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5"
                    aria-label="Panel principal"
                  >
                    <Home className="size-3.5" />
                    <span className="hidden sm:inline">Panel principal</span>
                  </Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>

            {segments.map((segment, index) => {
              const href = `/${segments.slice(0, index + 1).join("/")}`;
              const isLast = index === segments.length - 1;
              const label =
                routeLabels[segment] ??
                segment.charAt(0).toUpperCase() + segment.slice(1);

              return (
                <Fragment key={href}>
                  <BreadcrumbSeparator className="shrink-0" />
                  <BreadcrumbItem className="min-w-0">
                    {isLast ? (
                      <BreadcrumbPage className="truncate font-medium">
                        {label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link to={href} className="truncate">
                          {label}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <AlfrescoStatusBadge compact />

        <Button
          variant="outline"
          size="sm"
          asChild
          className={cn(
            "h-8 gap-2 rounded-lg border-border/80 px-2.5 text-xs font-normal shadow-2xs transition-colors sm:px-3",
            isSearchPage
              ? "bg-accent text-accent-foreground"
              : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          )}
        >
          <Link to="/buscar" aria-label="Ir a búsqueda global">
            <Search className="size-3.5 shrink-0" />
            <span className="hidden md:inline">Buscar documentos...</span>
            <kbd className="pointer-events-none hidden h-5 items-center rounded border border-border/80 bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground select-none md:inline-flex">
              Ctrl K
            </kbd>
          </Link>
        </Button>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="size-8 rounded-lg border-border/80 bg-background/80 text-muted-foreground shadow-2xs hover:text-foreground"
              aria-label={
                theme === "dark"
                  ? "Cambiar a modo claro"
                  : "Cambiar a modo oscuro"
              }
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          </TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
