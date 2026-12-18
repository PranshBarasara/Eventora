import { UserManager, WebStorageStateStore } from "oidc-client-ts";

const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL || "http://localhost:8180";
const keycloakRealm = import.meta.env.VITE_KEYCLOAK_REALM || "eventora";
const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || "eventora-frontend";
const appOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";

export const oidcAuthority = `${keycloakUrl}/realms/${keycloakRealm}`;

export function createUserManager(): UserManager {
  return new UserManager({
    authority: oidcAuthority,
    client_id: clientId,
    redirect_uri: `${appOrigin}/auth/callback`,
    post_logout_redirect_uri: `${appOrigin}/login`,
    response_type: "code",
    scope: "openid profile email",
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({ store: window.sessionStorage })
  });
}
