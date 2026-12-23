import { createBrowserRouter } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { MainLayout } from "@/layouts/MainLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { lazyPage } from "./lazy-page";
import { PageLoader } from "./PageLoader";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        element: <AuthLayout />,
        HydrateFallback: PageLoader,
        children: [
          {
            path: "/login",
            lazy: lazyPage(
              () => import("@/modules/auth/pages/LoginPage"),
              "LoginPage",
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <MainLayout />,
        HydrateFallback: PageLoader,
        children: [
          {
            index: true,
            lazy: lazyPage(
              () => import("@/modules/dashboard/pages/DashboardPage"),
              "DashboardPage",
            ),
          },
          {
            path: "documentos",
            lazy: lazyPage(
              () => import("@/modules/documentos/pages/DocumentosPage"),
              "DocumentosPage",
            ),
          },
          {
            path: "documentos/nuevo",
            lazy: async () => {
              const { DocumentoFormPage } = await import(
                "@/modules/documentos/pages/DocumentoFormPage"
              );
              return { element: <DocumentoFormPage mode="create" /> };
            },
          },
          {
            path: "documentos/:id/editar",
            lazy: async () => {
              const { DocumentoFormPage } = await import(
                "@/modules/documentos/pages/DocumentoFormPage"
              );
              return { element: <DocumentoFormPage mode="edit" /> };
            },
          },
          {
            path: "documentos/catalogar/:nodeId",
            lazy: async () => {
              const { DocumentoFormPage } = await import(
                "@/modules/documentos/pages/DocumentoFormPage"
              );
              return { element: <DocumentoFormPage mode="catalog" /> };
            },
          },
          {
            path: "carga-masiva",
            lazy: lazyPage(
              () => import("@/modules/documentos/pages/CargaMasivaPage"),
              "CargaMasivaPage",
            ),
          },
          {
            path: "buscar",
            lazy: lazyPage(
              () => import("@/modules/busqueda/pages/BusquedaPage"),
              "BusquedaPage",
            ),
          },
          {
            path: "perfil",
            lazy: lazyPage(
              () => import("@/modules/perfil/pages/PerfilPage"),
              "PerfilPage",
            ),
          },
          {
            path: "repositorio",
            lazy: lazyPage(
              () => import("@/modules/repositorio/pages/RepositorioPage"),
              "RepositorioPage",
            ),
          },
          {
            path: "repositorio/sitios/:siteId",
            lazy: lazyPage(
              () => import("@/modules/repositorio/pages/SitioConfigPage"),
              "SitioConfigPage",
            ),
          },
          {
            path: "catalogos",
            lazy: lazyPage(
              () => import("@/modules/catalogos/pages/CatalogosPage"),
              "CatalogosPage",
            ),
          },
          {
            path: "seguridad",
            lazy: lazyPage(
              () => import("@/modules/seguridad/pages/SeguridadPage"),
              "SeguridadPage",
            ),
          },
          {
            path: "auditoria",
            lazy: lazyPage(
              () => import("@/modules/auditoria/pages/AuditoriaPage"),
              "AuditoriaPage",
            ),
          },
          {
            path: "*",
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
]);
