import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Smartphone,
  User,
} from "lucide-react";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLoginPageModel } from "@/modules/auth/hooks/login-page/useLoginPageModel";

interface LoginSectionProps {
  step: ReturnType<typeof useLoginPageModel>["step"];
  errors: ReturnType<typeof useLoginPageModel>["errors"];
  register: ReturnType<typeof useLoginPageModel>["register"];
  showPassword: ReturnType<typeof useLoginPageModel>["showPassword"];
  setShowPassword: ReturnType<typeof useLoginPageModel>["setShowPassword"];
  isSubmitting: ReturnType<typeof useLoginPageModel>["isSubmitting"];
  handleOpenManualTotpStep: ReturnType<
    typeof useLoginPageModel
  >["handleOpenManualTotpStep"];
  setValue: ReturnType<typeof useLoginPageModel>["setValue"];
  currentTotp: ReturnType<typeof useLoginPageModel>["currentTotp"];
  handleBackToCredentials: ReturnType<
    typeof useLoginPageModel
  >["handleBackToCredentials"];
}

export function LoginSection({
  step,
  errors,
  register,
  showPassword,
  setShowPassword,
  isSubmitting,
  handleOpenManualTotpStep,
  setValue,
  currentTotp,
  handleBackToCredentials,
}: LoginSectionProps) {
  return (
    <>
      {step === "credentials" ? (
        <>
          <FormField
            label="Usuario o correo institucional"
            htmlFor="username"
            error={errors.username?.message}
          >
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="username"
                type="text"
                placeholder="usuario o nombre.apellido@ende.bo"
                autoComplete="username"
                className="h-11 rounded-lg pl-9"
                aria-invalid={Boolean(errors.username)}
                {...register("username")}
              />
            </div>
          </FormField>

          <FormField
            label="Contraseña"
            htmlFor="password"
            error={errors.password?.message}
          >
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                className="h-11 rounded-lg pl-9 pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
          </FormField>

          <div className="space-y-3 pt-1">
            <Button
              type="submit"
              className="group h-11 w-full cursor-pointer rounded-lg text-sm font-medium"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Ingresando...
                </>
              ) : (
                <>
                  <span>Ingresar a la plataforma</span>
                  <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-xs text-muted-foreground hover:text-foreground"
              disabled={isSubmitting}
              onClick={() => void handleOpenManualTotpStep()}
            >
              <Smartphone className="mr-1.5 size-3.5" />
              ¿Tienes código 2FA? Ingresarlo directamente
            </Button>
          </div>
        </>
      ) : (
        <>
          <FormField
            label="Código de verificación (6 dígitos)"
            htmlFor="totp"
            error={errors.totp?.message}
            hint="Abre Google Authenticator, Microsoft Authenticator o FreeOTP."
          >
            <Input
              id="totp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="000000"
              className="h-12 rounded-lg text-center font-mono text-xl tracking-[0.4em]"
              aria-invalid={Boolean(errors.totp)}
              {...register("totp", {
                onChange: (event) => {
                  const digitsOnly = String(event.target.value).replace(
                    /\D/g,
                    "",
                  );
                  setValue("totp", digitsOnly, { shouldValidate: false });
                },
              })}
            />
          </FormField>

          <div className="space-y-2.5 pt-1">
            <Button
              type="submit"
              className="group h-11 w-full cursor-pointer rounded-lg text-sm font-medium"
              disabled={isSubmitting || currentTotp.trim().length < 6}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Verificando código...
                </>
              ) : (
                <>
                  <span>Verificar e ingresar</span>
                  <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-10 w-full cursor-pointer rounded-lg text-xs"
              disabled={isSubmitting}
              onClick={handleBackToCredentials}
            >
              <ArrowLeft className="mr-1.5 size-3.5" />
              Volver a credenciales
            </Button>
          </div>
        </>
      )}
    </>
  );
}
