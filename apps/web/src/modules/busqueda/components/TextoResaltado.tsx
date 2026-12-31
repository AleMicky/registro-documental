import type { SegmentoTexto } from "@/modules/documentos";

/** Texto plano con las coincidencias marcadas. */
export function TextoResaltado({ segmentos }: { segmentos: SegmentoTexto[] }) {
  return segmentos.map((s, i) =>
    s.resaltado ? (
      <mark
        key={i}
        className="rounded-[3px] bg-amber-200/80 text-inherit dark:bg-amber-400/30"
      >
        {s.texto}
      </mark>
    ) : (
      <span key={i}>{s.texto}</span>
    ),
  );
}
