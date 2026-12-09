import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { keycloakConfig } from "@/lib/keycloak";
import { useAuthStore } from "@/store";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

export function LoginPage() {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const loginWithKeycloak = useAuthStore((state) => state.loginWithKeycloak);
  const authError = useAuthStore((state) => state.authError);
  const location = useLocation();

  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname || "/";

  const handleLogin = async () => {
    setIsRedirecting(true);
    try {
      await loginWithKeycloak(redirectTo);
    } finally {
      setIsRedirecting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Acceso institucional</CardTitle>
        <CardDescription>
          Inicie sesión con su cuenta corporativa a través de Keycloak (SSO).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <Button
          type="button"
          className="w-full"
          size="lg"
          onClick={() => void handleLogin()}
          disabled={isRedirecting}
        >
          {isRedirecting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Redirigiendo a Keycloak...
            </>
          ) : (
            <>
              <ShieldCheck className="mr-2 size-4" />
              Iniciar sesión con ENDE (Keycloak)
            </>
          )}
        </Button>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-center text-xs text-muted-foreground">
          Realm: <span className="font-medium">{keycloakConfig.realm || "—"}</span>
        </p>
      </CardFooter>
    </Card>
  );
}
