import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import logoEndeCorani from "@/assets/logo-ende-corani.png";
import logoEndeCoraniDark from "@/assets/logo-ende-corani-dark.png";
import { useAuthStore, useUiStore } from "@/store";
import { parseAuthLoginError } from "@/store/auth.store";
import {
  type LoginFormValues,
  loginSchema,
} from "@/modules/auth/schemas/login.schema";
import {
  type LocationState,
  type LoginStep,
} from "@/modules/auth/components/login-page/LoginPage.shared";

export function useLoginPageModel() {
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

  return {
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
  };
}
