import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAXIMO = 6;

interface BusquedasRecientesState {
  /** Textos buscados, del más reciente al más antiguo, por usuario. */
  porUsuario: Record<string, string[]>;
  recordar: (username: string, texto: string) => void;
  olvidar: (username: string) => void;
}

export const useBusquedasRecientesStore = create<BusquedasRecientesState>()(
  persist(
    (set) => ({
      porUsuario: {},
      recordar: (username, texto) =>
        set(({ porUsuario }) => {
          const otras = (porUsuario[username] ?? []).filter(
            (t) => t.toLowerCase() !== texto.toLowerCase(),
          );
          return {
            porUsuario: {
              ...porUsuario,
              [username]: [texto, ...otras].slice(0, MAXIMO),
            },
          };
        }),
      olvidar: (username) =>
        set(({ porUsuario }) => {
          const resto = { ...porUsuario };
          delete resto[username];
          return { porUsuario: resto };
        }),
    }),
    { name: "registro-documental-busquedas-recientes" },
  ),
);
