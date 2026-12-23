import { Plus, User, Users } from "lucide-react";
import { Controller } from "react-hook-form";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { NODE_ROLE_OPTIONS } from "@/modules/repositorio/components/sitio-folder-acl-card/SitioFolderAclCard.shared";
import { useSitioFolderAclCardModel } from "@/modules/repositorio/hooks/sitio-folder-acl-card/useSitioFolderAclCardModel";

interface SitioFolderAclCardSelectProps {
  handleAddRule: ReturnType<typeof useSitioFolderAclCardModel>["handleAddRule"];
  setAuthorityKind: ReturnType<
    typeof useSitioFolderAclCardModel
  >["setAuthorityKind"];
  addRuleForm: ReturnType<typeof useSitioFolderAclCardModel>["addRuleForm"];
  authorityKind: ReturnType<typeof useSitioFolderAclCardModel>["authorityKind"];
  authorityOptions: ReturnType<
    typeof useSitioFolderAclCardModel
  >["authorityOptions"];
}

export function SitioFolderAclCardSelect({
  handleAddRule,
  setAuthorityKind,
  addRuleForm,
  authorityKind,
  authorityOptions,
}: SitioFolderAclCardSelectProps) {
  return (
    <form
      onSubmit={handleAddRule}
      className="space-y-3 rounded-lg border border-border/70 bg-muted/15 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Agregar regla local
        </span>
        <div
          role="group"
          aria-label="Tipo de autoridad"
          className="inline-flex h-7 items-center gap-0.5 rounded-md border border-border/80 bg-muted/50 p-0.5"
        >
          <button
            type="button"
            onClick={() => {
              setAuthorityKind("group");
              addRuleForm.setValue("authorityId", "");
            }}
            className={cn(
              "inline-flex h-full items-center gap-1 rounded-sm px-2 text-[11px] font-medium transition-all",
              authorityKind === "group"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Users className="size-3" />
            Grupos
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthorityKind("user");
              addRuleForm.setValue("authorityId", "");
            }}
            className={cn(
              "inline-flex h-full items-center gap-1 rounded-sm px-2 text-[11px] font-medium transition-all",
              authorityKind === "user"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <User className="size-3" />
            Usuarios
          </button>
        </div>
      </div>

      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
        <FormField
          label={
            authorityKind === "group"
              ? "Grupo de Keycloak"
              : "Usuario de Keycloak"
          }
          error={addRuleForm.formState.errors.authorityId?.message}
        >
          <Controller
            control={addRuleForm.control}
            name="authorityId"
            render={({ field }) => (
              <AuthorityAutocomplete
                kind={authorityKind}
                options={authorityOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder={
                  authorityKind === "group"
                    ? "Buscar grupo GROUP_..."
                    : "Buscar usuario..."
                }
              />
            )}
          />
        </FormField>

        <FormField
          label="Rol en carpeta"
          error={addRuleForm.formState.errors.name?.message}
        >
          <Controller
            control={addRuleForm.control}
            name="name"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NODE_ROLE_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <Button
          type="submit"
          size="sm"
          variant="secondary"
          className="h-9 w-full gap-1.5 text-xs sm:w-auto"
        >
          <Plus className="size-3.5" />
          Agregar
        </Button>
      </div>
    </form>
  );
}
