import type { ReactNode } from "react";

interface FormSectionProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/** Sección de formulario: contexto a la izquierda y controles a la derecha. */
export function FormSection({
  title,
  description,
  children,
}: FormSectionProps) {
  return (
    <section className="grid min-w-0 gap-3 p-4 sm:p-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
      <div className="min-w-0 space-y-1">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}
