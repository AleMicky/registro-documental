interface Props {
  label: string;
  valor: string;
  /** Lo completó la persona; no viene de la carpeta ni del archivo. */
  editado: boolean;
}

/** Un dato del resumen: etiqueta arriba y valor debajo. */
export function DatoResumen({ label, valor, editado }: Props) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {label}
        {editado && (
          <span
            title="Completado por ti"
            className="size-1.5 shrink-0 rounded-full bg-primary"
          >
            <span className="sr-only">(completado por ti)</span>
          </span>
        )}
      </dt>
      <dd className="mt-0.5 text-xs font-medium break-words">{valor}</dd>
    </div>
  );
}
