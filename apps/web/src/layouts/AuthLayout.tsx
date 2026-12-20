import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/store";

export function AuthLayout() {
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  useEffect(() => {
    document.title = "Iniciar sesión · Registro Documental — ENDE Corani";
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 sm:p-6 lg:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:24px_24px] opacity-60"
      />

      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          className="gap-2 rounded-full bg-background/80 px-3 text-xs font-medium shadow-xs backdrop-blur-sm"
          aria-label={
            theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
          }
        >
          {theme === "dark" ? (
            <>
              <Sun className="size-3.5" />
              <span className="hidden sm:inline">Modo claro</span>
            </>
          ) : (
            <>
              <Moon className="size-3.5" />
              <span className="hidden sm:inline">Modo oscuro</span>
            </>
          )}
        </Button>
      </div>

      <main className="relative z-10 w-full max-w-4xl">
        <Outlet />
      </main>
    </div>
  );
}
