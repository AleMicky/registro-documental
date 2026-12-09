import { createBrowserRouter } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { DashboardPage } from "../pages/DashboardPage";
import { DocumentosPage } from "../pages/DocumentosPage";
import { ExpedientesPage } from "../pages/ExpedientesPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { SeguridadPage } from "../pages/SeguridadPage";

export const router = createBrowserRouter([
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
        path: "seguridad",
        element: <SeguridadPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);
