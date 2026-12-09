import Keycloak from "keycloak-js";

const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL ?? "";
const keycloakRealm = import.meta.env.VITE_KEYCLOAK_REALM ?? "";
const keycloakClientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID ?? "";

export const keycloakConfig = {
  url: keycloakUrl,
  realm: keycloakRealm,
  clientId: keycloakClientId,
};

export function isKeycloakConfigured(): boolean {
  return Boolean(keycloakUrl && keycloakRealm && keycloakClientId);
}

export const keycloak = new Keycloak({
  url: keycloakUrl,
  realm: keycloakRealm,
  clientId: keycloakClientId,
});

let initPromise: Promise<boolean> | null = null;

export function initKeycloak(): Promise<boolean> {
  if (!isKeycloakConfigured()) {
    return Promise.resolve(false);
  }

  if (!initPromise) {
    initPromise = keycloak.init({
      onLoad: "check-sso",
      pkceMethod: "S256",
      checkLoginIframe: false,
    });
  }

  return initPromise;
}

export async function getValidAccessToken(): Promise<string | null> {
  if (!keycloak.authenticated) {
    return null;
  }

  try {
    await keycloak.updateToken(30);
    return keycloak.token ?? null;
  } catch {
    return null;
  }
}
