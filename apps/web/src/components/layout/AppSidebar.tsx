import {
  ChevronsUpDown,
  ClipboardList,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  Library,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logoEndeCorani from "@/assets/logo-ende-corani.png";
import logoEndeCoraniDark from "@/assets/logo-ende-corani-dark.png";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { useAuthStore, useUiStore } from "@/store";

const gestionItems = [
  { to: "/", label: "Panel principal", icon: LayoutDashboard },
  { to: "/expedientes", label: "Expedientes", icon: FolderOpen },
  { to: "/documentos", label: "Documentos", icon: FileText },
  { to: "/carga-masiva", label: "Carga masiva", icon: FileSpreadsheet },
  { to: "/buscar", label: "Búsqueda global", icon: FileSearch },
];

const administracionItems = [
  { to: "/repositorio", label: "Repositorio", icon: HardDrive },
  { to: "/catalogos", label: "Catálogos", icon: Library },
  { to: "/seguridad", label: "Seguridad", icon: ShieldCheck },
  { to: "/auditoria", label: "Auditoría", icon: ClipboardList },
];

export function AppSidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const theme = useUiStore((state) => state.theme);
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;
  const logoSrc = theme === "dark" ? logoEndeCoraniDark : logoEndeCorani;

  const handleLogout = () => {
    void logout().then(() => {
      navigate("/login", { replace: true });
    });
  };

  const isRouteActive = (to: string) => {
    if (to === "/") return pathname === "/";
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="border-b border-sidebar-border/80 px-3 py-2.5 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              tooltip="ENDE Corani — Registro Documental"
              className="group/brand h-auto flex-col items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center transition-colors hover:bg-sidebar-accent/70 group-data-[collapsible=icon]:rounded-lg group-data-[collapsible=icon]:border group-data-[collapsible=icon]:border-sidebar-border/80 group-data-[collapsible=icon]:bg-background/80 group-data-[collapsible=icon]:p-0.5!"
            >
              <Link to="/">
                <img
                  src={logoSrc}
                  alt="ENDE Corani"
                  className="h-10 w-auto max-w-full select-none object-contain transition-transform duration-200 group-hover/brand:scale-[1.02] group-data-[collapsible=icon]:h-full group-data-[collapsible=icon]:w-full"
                />
                <span className="rounded-full border border-sidebar-border/80 bg-background/70 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase group-data-[collapsible=icon]:hidden">
                  Registro Documental
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-1 overflow-x-hidden">
        <SidebarGroup className="py-1.5">
          <SidebarGroupLabel className="h-7 text-[11px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase">
            Gestión Documental
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {gestionItems.map(({ to, label, icon: Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    asChild
                    isActive={isRouteActive(to)}
                    tooltip={label}
                    className="h-8.5 rounded-lg px-2.5 text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[active=true]:ring-1 data-[active=true]:ring-sidebar-border/80"
                  >
                    <Link to={to}>
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {canManageSecurity && (
          <>
            <div
              aria-hidden="true"
              className="mx-3 h-px shrink-0 bg-sidebar-border/70 group-data-[collapsible=icon]:mx-2"
            />
            <SidebarGroup className="py-1.5">
              <SidebarGroupLabel className="h-7 text-[11px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase">
                Administración
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {administracionItems.map(({ to, label, icon: Icon }) => (
                    <SidebarMenuItem key={to}>
                      <SidebarMenuButton
                        asChild
                        isActive={isRouteActive(to)}
                        tooltip={label}
                        className="h-8.5 rounded-lg px-2.5 text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[active=true]:ring-1 data-[active=true]:ring-sidebar-border/80"
                      >
                        <Link to={to}>
                          <Icon />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/80 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="rounded-lg transition-colors hover:bg-sidebar-accent/70 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="size-8 rounded-lg border border-sidebar-border/80">
                    <AvatarFallback className="rounded-lg bg-sidebar-primary/10 text-xs font-semibold text-sidebar-foreground">
                      {user?.initials ?? "EN"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">
                      {user?.name ?? "Usuario ENDE"}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user?.email ?? "usuario@ende.bo"}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-lg"
                side="top"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user?.name ?? "Usuario ENDE"}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email ?? "usuario@ende.bo"}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/perfil">
                    <User className="mr-2 size-4" />
                    <span>Mi perfil y 2FA</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
