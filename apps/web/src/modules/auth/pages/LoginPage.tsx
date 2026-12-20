import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileSearch,
  FolderOpen,
  History,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  User,
} from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import logoEndeCorani from "@/assets/logo-ende-corani.png";
import logoEndeCoraniDark from "@/assets/logo-ende-corani-dark.png";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore, useUiStore } from "@/store";
import { parseAuthLoginError } from "@/store/auth.store";
import { type LoginFormValues, loginSchema } from "../schemas/login.schema";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

type LoginStep = "credentials" | "totp";

const CURRENT_YEAR = new Date().getFullYear();

const platformModules = [
  { icon: FolderOpen, label: "Expedientes" },
  { icon: FileSearch, label: "Búsqueda global" },
  { icon: ShieldCheck, label: "Control de acceso" },
  { icon: History, label: "Auditoría" },
];

export function LoginPage() {
  const [step, setStep] = useState<LoginStep>("credentials");
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [setupNotice, setSetupNotice] = useState<{
    message: string;
    url?: string;
  } | null>(null);
  const login = useAuthStore((state) => state.login);
  const theme = useUiStore((state) => state.theme);
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname || "/";
  const logoSrc = theme === "dark" ? logoEndeCoraniDark : logoEndeCorani;

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setFocus,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      totp: "",
    },
  });

  const currentUsername = useWatch({ control, name: "username" }) ?? "";
  const currentTotp = useWatch({ control, name: "totp" }) ?? "";

  const handleOpenManualTotpStep = async () => {
    setSubmitError(null);
    setSetupNotice(null);
    const valid = await trigger(["username", "password"]);
    if (!valid) return;
    setStep("totp");
    requestAnimationFrame(() => setFocus("totp"));
  };

  const handleBackToCredentials = () => {
    setStep("credentials");
    setSubmitError(null);
    setSetupNotice(null);
    setValue("totp", "");
  };

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    setSetupNotice(null);

    if (step === "totp" && !/^\d{6,8}$/.test((values.totp ?? "").trim())) {
      setSubmitError(
        "Ingrese el código de verificación de 6 dígitos de su aplicación autenticadora.",
      );
      return;
    }

    try {
      await login({
        username: values.username,
        password: values.password,
        totp: step === "totp" ? values.totp?.trim() : undefined,
      });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const parsed = parseAuthLoginError(error);

      if (parsed.code === "TOTP_REQUIRED") {
        setStep("totp");
        setValue("totp", "");
        requestAnimationFrame(() => setFocus("totp"));
        return;
      }

      if (
        parsed.code === "TOTP_SETUP_REQUIRED" ||
        parsed.code === "ACCOUNT_SETUP_REQUIRED"
      ) {
        setSetupNotice({
          message: parsed.message,
          url: parsed.accountSetupUrl,
        });
        return;
      }

      setSubmitError(parsed.message);
    }
  };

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
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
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
