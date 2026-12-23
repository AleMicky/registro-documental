import { ExternalLink, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  CURRENT_YEAR,
  platformModules,
} from "@/modules/auth/components/login-page/LoginPage.shared";
import { useLoginPageModel } from "@/modules/auth/hooks/login-page/useLoginPageModel";
import { LoginSection } from "@/modules/auth/components/login-page/LoginSection";

export function LoginPage() {
  const m0 = useLoginPageModel();
  const {
    step,
    showPassword,
    setShowPassword,
    submitError,
    setupNotice,
    logoSrc,
    register,
    handleSubmit,
    setValue,
    errors,
    isSubmitting,
    currentUsername,
    currentTotp,
    handleOpenManualTotpStep,
    handleBackToCredentials,
    onSubmit,
  } = m0;

  return (
    <div className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-lg md:grid-cols-12">
      <section className="relative hidden flex-col justify-between border-r border-border bg-muted/40 p-9 md:col-span-5 md:flex lg:p-10">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium tracking-widest uppercase">
            ENDE Corani
          </span>
          <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px]">
            SGRD
          </span>
        </div>

        <div className="my-auto space-y-6 py-8">
          <img
            src={logoSrc}
            alt="ENDE Corani"
            className="h-20 w-auto select-none object-contain"
          />

          <div className="h-px w-12 bg-border" />

          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Registro Documental
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Plataforma institucional para la organización, resguardo y
              consulta segura de expedientes y documentos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {platformModules.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/70 px-2.5 py-2 text-xs font-medium text-muted-foreground"
              >
                <Icon className="size-3.5 shrink-0 text-foreground/75" />
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
          <span>© {CURRENT_YEAR} ENDE Corani S.A.</span>
          <span>Uso interno</span>
        </div>
      </section>

      <section className="flex flex-col justify-center p-6 sm:p-10 md:col-span-7 lg:p-12">
        <div className="mx-auto w-full max-w-sm space-y-7">
          <div className="flex flex-col items-center gap-3 text-center md:hidden">
            <img
              src={logoSrc}
              alt="ENDE Corani"
              className="h-14 w-auto select-none object-contain"
            />
            <span className="rounded-full border border-border bg-muted px-3 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Registro Documental
            </span>
          </div>

          {step === "credentials" ? (
            <div className="space-y-1.5 text-center md:text-left">
              <p className="hidden text-xs font-medium tracking-widest text-muted-foreground uppercase md:block">
                Acceso institucional
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Iniciar sesión
              </h2>
              <p className="text-sm text-muted-foreground">
                Ingrese sus credenciales institucionales para continuar.
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                <Smartphone className="size-3.5" />
                <span>Verificación en dos pasos (2FA)</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                Código de verificación
              </h2>
              <p className="text-sm text-muted-foreground">
                Ingresa el código de 6 dígitos generado en tu aplicación
                autenticadora para{" "}
                <span className="font-mono font-medium text-foreground">
                  {currentUsername}
                </span>
                .
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            {submitError && <ErrorAlert message={submitError} />}

            {setupNotice && (
              <div
                role="status"
                className="space-y-3 rounded-lg border border-border bg-muted/50 p-4 text-sm"
              >
                <div className="flex items-start gap-2.5">
                  <KeyRound className="mt-0.5 size-4 shrink-0 text-foreground" />
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">
                      Configuración pendiente en Keycloak
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {setupNotice.message}
                    </p>
                  </div>
                </div>
                {setupNotice.url && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full gap-2"
                    asChild
                  >
                    <a
                      href={setupNotice.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Configurar 2FA en Keycloak</span>
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                )}
              </div>
            )}

            <LoginSection
              step={step}
              errors={errors}
              register={register}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              isSubmitting={isSubmitting}
              handleOpenManualTotpStep={handleOpenManualTotpStep}
              setValue={setValue}
              currentTotp={currentTotp}
              handleBackToCredentials={handleBackToCredentials}
            />
          </form>

          <div className="flex items-center justify-center gap-2 border-t border-border/60 pt-5 text-xs text-muted-foreground md:justify-start">
            <ShieldCheck className="size-3.5 shrink-0" />
            <span>
              {step === "totp"
                ? "Validación de doble factor gestionada por Keycloak"
                : "Acceso restringido a personal autorizado"}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
