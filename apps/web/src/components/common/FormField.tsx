import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  /** Densidad reducida para fichas con muchos campos. */
  compact?: boolean;
  /** Contenido a la derecha de la etiqueta (contadores, ayudas). */
  labelAddon?: ReactNode;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  compact = false,
  labelAddon,
  children,
}: FormFieldProps) {
  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className={compact ? "text-xs" : undefined}>
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </Label>
        {labelAddon}
      </div>
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
