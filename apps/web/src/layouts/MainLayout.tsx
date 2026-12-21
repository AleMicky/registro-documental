import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { APP_HORIZONTAL_PADDING } from "@/components/common";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store";

const CURRENT_YEAR = new Date().getFullYear();

const ROUTE_TITLES: Record<string, string> = {
  "/": "Panel principal",
  "/expedientes": "Expedientes",
  "/documentos": "Documentos",
  "/buscar": "Búsqueda global",
  "/perfil": "Mi perfil",
  "/repositorio": "Repositorio",
  "/catalogos": "Catálogos",
  "/seguridad": "Seguridad",
  "/auditoria": "Auditoría",
};

const APP_TITLE_SUFFIX = "Registro Documental — ENDE Corani";

export function MainLayout() {
  const { pathname } = useLocation();
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });

    const segments = pathname.split("/").filter(Boolean);
    const baseRoute = `/${segments[0] ?? ""}`;
    let pageTitle = ROUTE_TITLES[baseRoute];
    if (segments[0] === "documentos") {
      if (segments[1] === "nuevo") pageTitle = "Nuevo documento";
      else if (segments[2] === "editar") pageTitle = "Editar ficha documental";
      else if (segments[1] === "catalogar") pageTitle = "Catalogar archivo";
    }
    document.title = pageTitle
      ? `${pageTitle} · ${APP_TITLE_SUFFIX}`
      : APP_TITLE_SUFFIX;
  }, [pathname]);

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-background focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-foreground focus:shadow-md"
      >
        Saltar al contenido principal
      </a>

      <AppSidebar />

      <SidebarInset className="min-w-0 overflow-x-clip bg-background md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border/75 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-0">
        <AppHeader />

        <div
          id="main-content"
          className="flex flex-1 flex-col bg-muted/35 md:rounded-b-xl dark:bg-background"
        >
          <div
            className={cn(
              "w-full min-w-0 flex-1 py-5 sm:py-6 lg:py-6",
              APP_HORIZONTAL_PADDING,
            )}
          >
            <Outlet />
          </div>

          <footer
            className={cn(
              "mt-auto border-t border-border/60 bg-background/70 py-3 md:rounded-b-xl",
              APP_HORIZONTAL_PADDING,
            )}
          >
            <div className="flex w-full flex-col items-center justify-between gap-1.5 text-[11px] text-muted-foreground sm:flex-row">
              <span>
                © {CURRENT_YEAR} ENDE Corani S.A. · Sistema de Gestión y
                Registro Documental
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded border border-border/80 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground/75">
                  SGRD
                </span>
                <span>Uso interno</span>
              </div>
            </div>
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
