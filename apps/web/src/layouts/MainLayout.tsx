import {
  FileText,
  FolderOpen,
  LayoutDashboard,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useUiStore } from "../store";

const navItems = [
  { to: "/", label: "Panel principal", icon: LayoutDashboard, end: true },
  { to: "/expedientes", label: "Expedientes", icon: FolderOpen, end: false },
  { to: "/documentos", label: "Documentos", icon: FileText, end: false },
  { to: "/seguridad", label: "Seguridad", icon: ShieldCheck, end: false },
];

export function MainLayout() {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex items-center gap-4 bg-[#173B63] px-6 py-4 text-white">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Alternar menú lateral"
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
        >
          <Menu size={20} />
        </button>

        <div>
          <h1 className="text-xl font-semibold">ENDE | Registro Documental</h1>
          <p className="text-sm text-slate-300">
            Plataforma de gestión documental institucional
          </p>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-76px)]">
        {sidebarOpen && (
          <aside className="w-64 shrink-0 border-r border-slate-200 bg-white p-4">
            <nav className="flex flex-col gap-1" aria-label="Navegación principal">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-[#087E83]/10 text-[#087E83]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        )}

        <main className="flex-1 p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
