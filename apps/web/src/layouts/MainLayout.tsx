import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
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

    const baseRoute = `/${pathname.split("/").filter(Boolean)[0] ?? ""}`;
    const pageTitle = ROUTE_TITLES[baseRoute];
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
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
            <Outlet />
          </div>

          <footer className="mt-auto border-t border-border/60 bg-background/70 px-4 py-3 sm:px-6 md:rounded-b-xl lg:px-8">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-1.5 text-[11px] text-muted-foreground sm:flex-row">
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
