import { Clock, FileSearch, Lightbulb, Shapes } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";

const TIPOS_VISIBLES = 8;
const ANIO_ACTUAL = new Date().getFullYear();

interface BusquedaInicioProps {
  opciones: BusquedaOpciones;
  recientes: string[];
  onBuscarTexto: (texto: string) => void;
  onElegirTipo: (codigo: string) => void;
  onOlvidarRecientes: () => void;
}

/** Puntos de partida antes de la primera búsqueda. */
export function BusquedaInicio({
  opciones,
  recientes,
  onBuscarTexto,
  onElegirTipo,
  onOlvidarRecientes,
}: BusquedaInicioProps) {
  const { conteos } = opciones;
  const tipos = opciones.tipos
    .map((t) => ({
      ...t,
      total: conteos?.metadatos.tipoDocumental?.[t.value.toUpperCase()] ?? 0,
    }))
    .filter((t) => t.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, TIPOS_VISIBLES);
  const extension = Object.entries(conteos?.extension ?? {}).sort(
    ([, a], [, b]) => b - a,
  )[0]?.[0];
  // Con lo que hay en el repositorio, para que siempre den resultados.
  const ejemplos = tipos.length
    ? [
        `${tipos[0].label} ${ANIO_ACTUAL}`,
        ...(extension ? [`${tipos[0].label} ${extension}`] : []),
      ]
    : [];

  return (
    <div className="grid gap-5 px-1 py-3 sm:px-3">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted/30 text-muted-foreground">
          <FileSearch className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground">
            ¿Qué documento buscas?
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            El tipo, el año o la extensión que escribas se convierten en
            filtros; el resto se busca también dentro de los archivos. Usa
            «comillas» para una frase exacta.
          </p>
        </div>
      </div>

      {recientes.length > 0 && (
        <Seccion
          icono={<Clock className="size-3.5" />}
          titulo="Búsquedas recientes"
          accion={
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={onOlvidarRecientes}
            >
              Borrar
            </Button>
          }
        >
          {recientes.map((texto) => (
            <Opcion key={texto} onClick={() => onBuscarTexto(texto)}>
              {texto}
            </Opcion>
          ))}
        </Seccion>
      )}

      {tipos.length > 0 && (
        <Seccion
          icono={<Shapes className="size-3.5" />}
          titulo="Explorar por tipo documental"
        >
          {tipos.map((t) => (
            <Opcion key={t.value} onClick={() => onElegirTipo(t.value)}>
              {t.label}
              <span className="text-muted-foreground tabular-nums">
                {t.total}
              </span>
            </Opcion>
          ))}
        </Seccion>
      )}

      {ejemplos.length > 0 && (
        <Seccion
          icono={<Lightbulb className="size-3.5" />}
          titulo="Prueba a escribir"
        >
          {ejemplos.map((texto) => (
            <Opcion key={texto} onClick={() => onBuscarTexto(texto)}>
              {texto}
            </Opcion>
          ))}
        </Seccion>
      )}
    </div>
  );
}

function Seccion({
  icono,
  titulo,
  accion,
  children,
}: {
  icono: ReactNode;
  titulo: string;
  accion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icono}
        <h3>{titulo}</h3>
        {accion && <span className="ml-1">{accion}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </section>
  );
}

function Opcion({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-auto min-h-8 max-w-full gap-1.5 px-2.5 py-1 text-left text-xs font-normal break-words whitespace-normal"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
