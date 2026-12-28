import { useQuery } from "@tanstack/react-query";
import { getDashboardResumen } from "../services/dashboard.service";

export const dashboardKeys = {
  resumen: ["dashboard", "resumen"] as const,
};

export function useDashboardResumenQuery() {
  return useQuery({
    queryKey: dashboardKeys.resumen,
    queryFn: getDashboardResumen,
    // El panel resume cambios hechos en otros módulos: se refresca al entrar.
    refetchOnMount: "always",
  });
}
