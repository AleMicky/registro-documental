import { createBrowserRouter } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { MainLayout } from "@/layouts/MainLayout";
import { AuditoriaPage } from "@/modules/auditoria";
import { LoginPage } from "@/modules/auth";
import { BusquedaPage } from "@/modules/busqueda";
import { CatalogosPage } from "@/modules/catalogos";
import { DashboardPage } from "@/modules/dashboard";
import { DocumentosPage } from "@/modules/documentos";
import { ExpedientesPage } from "@/modules/expedientes";
import { PerfilPage } from "@/modules/perfil";
import { RepositorioPage } from "@/modules/repositorio";
import { SeguridadPage } from "@/modules/seguridad";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            path: "/login",
            element: <LoginPage />,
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
        children: [
          {
            index: true,
            element: <DashboardPage />,
          },
          {
            path: "expedientes",
            element: <ExpedientesPage />,
          },
          {
            path: "documentos",
            element: <DocumentosPage />,
          },
          {
            path: "buscar",
            element: <BusquedaPage />,
          },
          {
            path: "perfil",
            element: <PerfilPage />,
          },
          {
            path: "repositorio",
            element: <RepositorioPage />,
          },
          {
            path: "catalogos",
            element: <CatalogosPage />,
          },
          {
            path: "seguridad",
            element: <SeguridadPage />,
          },
          {
            path: "auditoria",
            element: <AuditoriaPage />,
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
