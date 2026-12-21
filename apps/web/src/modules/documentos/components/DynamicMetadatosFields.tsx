import {
  Calendar,
  CheckCircle2,
  Coins,
  Globe,
  Hash,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { CatMetadatoCampo } from "@/modules/catalogos";
import { dedupeMetadatosCampos } from "../utils/metadatos.utils";

const NONE_OPTION = "__NONE__";

interface DynamicMetadatosFieldsProps {
  campos: CatMetadatoCampo[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  selectedTipoLabel?: string | null;
  onChange: (clave: string, value: unknown) => void;
}

function isCampoFilled(campo: CatMetadatoCampo, raw: unknown): boolean {
  if (campo.tipoDato === "BOOLEANO") {
    return raw === true || raw === false || raw === "true" || raw === "false";
  }
  if (raw === undefined || raw === null) return false;
  return String(raw).trim().length > 0;
}

interface FieldItemProps {
  campo: CatMetadatoCampo;
  rawVal: unknown;
  fieldError?: string;
  disabled: boolean;
  onChange: (clave: string, value: unknown) => void;
}

function DynamicFieldItem({
  campo,
  rawVal,
  fieldError,
  disabled,
  onChange,
}: FieldItemProps) {
  const strVal = rawVal === undefined || rawVal === null ? "" : String(rawVal);
  const inputId = `dyn-meta-${campo.clave}`;
  const isError = Boolean(fieldError);

  if (campo.tipoDato === "TEXTAREA") {
    return (
      <div className="space-y-1 sm:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor={inputId}
            className="text-xs font-medium text-foreground"
          >
            {campo.etiqueta}
            {campo.obligatorio && (
              <span className="ml-0.5 text-destructive">*</span>
            )}
          </Label>
          {campo.descripcion && (
            <span className="truncate text-[10px] text-muted-foreground">
              {campo.descripcion}
            </span>
          )}
        </div>
        <textarea
          id={inputId}
          rows={2}
          disabled={disabled}
          value={strVal}
          placeholder={campo.descripcion ?? `Ingrese ${campo.etiqueta.toLowerCase()}...`}
          onChange={(e) => onChange(campo.clave, e.target.value)}
          className={cn(
            "flex w-full resize-y rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            isError ? "border-destructive focus-visible:ring-destructive" : "border-input",
          )}
        />
        {fieldError && (
          <p className="text-[11px] font-medium text-destructive">{fieldError}</p>
        )}
      </div>
    );
  }

  if (campo.tipoDato === "BOOLEANO") {
    const boolVal = rawVal === true || rawVal === "true";
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2 transition-colors",
          boolVal ? "border-primary/35 bg-primary/[0.03]" : "border-border/80",
          isError && "border-destructive",
        )}
      >
        <div className="min-w-0">
          <Label
            htmlFor={inputId}
            className="cursor-pointer text-xs font-medium text-foreground"
          >
            {campo.etiqueta}
            {campo.obligatorio && (
              <span className="ml-0.5 text-destructive">*</span>
            )}
          </Label>
          {campo.descripcion && (
            <p className="truncate text-[11px] text-muted-foreground">
              {campo.descripcion}
            </p>
          )}
          {fieldError && (
            <p className="mt-0.5 text-[11px] font-medium text-destructive">
              {fieldError}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              "text-[10px] font-medium",
              boolVal ? "text-primary" : "text-muted-foreground",
            )}
          >
            {boolVal ? "Sí" : "No"}
          </span>
          <Switch
            id={inputId}
            checked={boolVal}
            disabled={disabled}
            onCheckedChange={(checked) => onChange(campo.clave, checked)}
          />
        </div>
      </div>
    );
  }

  if (campo.tipoDato === "SELECCION") {
    return (
      <div className="space-y-1">
        <Label
          htmlFor={inputId}
          className="text-xs font-medium text-foreground"
        >
          {campo.etiqueta}
          {campo.obligatorio && (
            <span className="ml-0.5 text-destructive">*</span>
          )}
        </Label>
        <Select
          value={strVal || NONE_OPTION}
          disabled={disabled}
          onValueChange={(v) =>
            onChange(campo.clave, v === NONE_OPTION ? "" : v)
          }
        >
          <SelectTrigger
            id={inputId}
            className={cn(
              "h-8.5 w-full bg-background text-xs",
              isError && "border-destructive focus-visible:ring-destructive",
            )}
          >
            <SelectValue
              placeholder={campo.descripcion || "Seleccionar opción"}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE_OPTION}>Sin especificar</SelectItem>
            {campo.opciones.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {campo.descripcion && !fieldError && (
          <p className="truncate text-[10px] text-muted-foreground">
            {campo.descripcion}
          </p>
        )}
        {fieldError && (
          <p className="text-[11px] font-medium text-destructive">{fieldError}</p>
        )}
      </div>
    );
  }

  const isDate = campo.tipoDato === "FECHA";
  const isNumber = campo.tipoDato === "NUMERO";
  const isMoney = campo.tipoDato === "MONEDA";
  const htmlType = isDate ? "date" : isNumber || isMoney ? "number" : "text";
  const hasLeftIcon = isNumber || isMoney || isDate;

  return (
    <div className="space-y-1">
      <Label
        htmlFor={inputId}
        className="text-xs font-medium text-foreground"
      >
        {campo.etiqueta}
        {campo.obligatorio && (
          <span className="ml-0.5 text-destructive">*</span>
        )}
      </Label>
      <div className="relative">
        {isMoney && (
          <Coins className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        )}
        {isNumber && (
          <Hash className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        )}
        {isDate && (
          <Calendar className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        )}
        <Input
          id={inputId}
          type={htmlType}
          step={isMoney ? "0.01" : "any"}
          disabled={disabled}
          value={strVal}
          placeholder={
            campo.descripcion ??
            (isMoney ? "0.00" : isNumber ? "0" : `Ingrese ${campo.etiqueta.toLowerCase()}...`)
          }
          className={cn(
            "h-8.5 bg-background text-xs",
            hasLeftIcon && "pl-8",
            (isNumber || isMoney) && "tabular-nums",
            isError && "border-destructive focus-visible:ring-destructive",
          )}
          onChange={(e) => onChange(campo.clave, e.target.value)}
        />
      </div>
      {campo.descripcion && !fieldError && (
        <p className="truncate text-[10px] text-muted-foreground">
          {campo.descripcion}
        </p>
      )}
      {fieldError && (
        <p className="text-[11px] font-medium text-destructive">{fieldError}</p>
      )}
    </div>
  );
}

export function DynamicMetadatosFields({
  campos,
  values,
  errors,
  disabled = false,
  isLoading = false,
  isFetching = false,
  selectedTipoLabel,
  onChange,
}: DynamicMetadatosFieldsProps) {
  const uniqueCampos = useMemo(() => dedupeMetadatosCampos(campos), [campos]);

  const { specificCampos, globalCampos, filledCount, requiredCount, requiredFilledCount } =
    useMemo(() => {
      const specific: CatMetadatoCampo[] = [];
      const global: CatMetadatoCampo[] = [];
      let filled = 0;
      let required = 0;
      let requiredFilled = 0;

      for (const campo of uniqueCampos) {
        if (campo.tipoDocumentalId !== null) {
          specific.push(campo);
        } else {
          global.push(campo);
        }

        const isFilled = isCampoFilled(campo, values[campo.clave]);
        if (isFilled) filled += 1;
        if (campo.obligatorio) {
          required += 1;
          if (isFilled) requiredFilled += 1;
        }
      }

      return {
        specificCampos: specific,
        globalCampos: global,
        filledCount: filled,
        requiredCount: required,
        requiredFilledCount: requiredFilled,
      };
    }, [uniqueCampos, values]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-primary" />
          <span>Cargando campos dinámicos...</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (uniqueCampos.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-border/80 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground">
        <Sparkles className="size-4 shrink-0 text-muted-foreground/70" />
        <p>
          {selectedTipoLabel
            ? `El tipo documental "${selectedTipoLabel}" no tiene campos dinámicos adicionales configurados.`
            : "Selecciona un tipo documental en la sección anterior para cargar sus metadatos dinámicos configurados."}
        </p>
      </div>
    );
  }

  const hasBothGroups = specificCampos.length > 0 && globalCampos.length > 0;
  const allRequiredDone =
    requiredCount > 0 && requiredFilledCount === requiredCount;

  return (
    <div className="space-y-3.5">
      {/* Meta status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <SlidersHorizontal className="size-3.5 text-primary" />
            <span>
              {uniqueCampos.length} campo{uniqueCampos.length === 1 ? "" : "s"}{" "}
              activo{uniqueCampos.length === 1 ? "" : "s"}
            </span>
          </span>
          {isFetching && (
            <Loader2 className="size-3 animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {requiredCount > 0 && (
            <Badge
              variant="outline"
              className={cn(
                "h-5 gap-1 px-1.5 text-[10px] font-medium tabular-nums",
                allRequiredDone
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
              )}
            >
              {allRequiredDone && <CheckCircle2 className="size-2.5" />}
              Obligatorios: {requiredFilledCount}/{requiredCount}
            </Badge>
          )}
          <Badge
            variant="secondary"
            className="h-5 px-1.5 text-[10px] font-normal tabular-nums"
          >
            {filledCount}/{uniqueCampos.length} completos
          </Badge>
        </div>
      </div>

      {/* Campos específicos del tipo documental */}
      {specificCampos.length > 0 && (
        <div className="space-y-2.5">
          {hasBothGroups && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <Tag className="size-3 text-primary" />
              <span>
                Específicos de {selectedTipoLabel || "tipo documental"}
              </span>
              <span className="font-mono text-[10px] font-normal text-muted-foreground/75">
                ({specificCampos.length})
              </span>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {specificCampos.map((campo) => (
              <DynamicFieldItem
                key={campo.id}
                campo={campo}
                rawVal={values[campo.clave]}
                fieldError={errors[campo.clave]}
                disabled={disabled}
                onChange={onChange}
              />
            ))}
          </div>
        </div>
      )}

      {/* Campos globales */}
      {globalCampos.length > 0 && (
        <div
          className={cn(
            "space-y-2.5",
            hasBothGroups && "border-t border-border/60 pt-3",
          )}
        >
          {hasBothGroups && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <Globe className="size-3 text-muted-foreground" />
              <span>Metadatos globales</span>
              <span className="font-mono text-[10px] font-normal text-muted-foreground/75">
                ({globalCampos.length})
              </span>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {globalCampos.map((campo) => (
              <DynamicFieldItem
                key={campo.id}
                campo={campo}
                rawVal={values[campo.clave]}
                fieldError={errors[campo.clave]}
                disabled={disabled}
                onChange={onChange}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
