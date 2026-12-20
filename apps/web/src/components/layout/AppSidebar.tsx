import {
  ChevronsUpDown,
  ClipboardList,
  FileSearch,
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
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              tooltip="ENDE Corani | Registro Documental"
              className="gap-2.5 py-1.5 group-data-[collapsible=icon]:justify-center"
            >
              <Link to="/">
                <img
                  src={logoSrc}
                  alt="ENDE Corani"
                  className="h-9 w-auto shrink-0 select-none object-contain group-data-[collapsible=icon]:size-8"
                />
                <div className="grid flex-1 border-l border-sidebar-border pl-2.5 text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-xs font-semibold text-sidebar-foreground">
                    Registro
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    Documental
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Gestión Documental</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {gestionItems.map(({ to, label, icon: Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    asChild
                    isActive={isRouteActive(to)}
                    tooltip={label}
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
          <SidebarGroup>
            <SidebarGroupLabel>Administración</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {administracionItems.map(({ to, label, icon: Icon }) => (
                  <SidebarMenuItem key={to}>
                    <SidebarMenuButton
                      asChild
                      isActive={isRouteActive(to)}
                      tooltip={label}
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
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="size-8 rounded-lg">
                    <AvatarFallback className="rounded-lg">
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
                  <ChevronsUpDown className="ml-auto size-4" />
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
                <DropdownMenuItem onClick={handleLogout}>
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
