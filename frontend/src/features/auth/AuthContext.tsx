import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User as OidcUser, UserManager } from "oidc-client-ts";
import { apiClient, setAuthTokenHeader } from "../../services/apiClient";
import type { AuthState, IdentityProfile, UserRole } from "../../types/auth";
import { createUserManager } from "./oidcConfig";

export interface AuthContextValue extends AuthState {
  login: (redirectPath?: string) => Promise<void>;
  logout: () => Promise<void>;
  completeLogin: () => Promise<string>;
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
  managerOverride
}: {
  children: ReactNode;
  managerOverride?: UserManager;
}) {
  const userManager = useMemo(() => managerOverride ?? createUserManager(), [managerOverride]);
  const inFlightSyncRef = useRef<Promise<void> | null>(null);

  const [state, setState] = useState<AuthState>({
    isLoading: true,
    isAuthenticated: false,
    accessToken: null,
    profile: null,
    roles: [],
    sessionExpired: false,
    error: null
  });

  const syncBackendProfile = useCallback(async (oidcUser: OidcUser | null) => {
    if (inFlightSyncRef.current) {
      return inFlightSyncRef.current;
    }

    const task = (async () => {
      if (!oidcUser || oidcUser.expired || !oidcUser.access_token) {
        setAuthTokenHeader(null);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isAuthenticated: false,
          accessToken: null,
          profile: null,
          roles: []
        }));
        return;
      }

      setAuthTokenHeader(oidcUser.access_token);
      try {
        const response = await apiClient.get<IdentityProfile>("/api/v1/identity/me");
        const profile = response.data;
        setState({
          isLoading: false,
          isAuthenticated: true,
          accessToken: oidcUser.access_token,
          profile,
          roles: profile.roles,
          sessionExpired: false,
          error: null
        });
      } catch (err) {
        setAuthTokenHeader(null);
        const message = axiosErrorMessage(err);
        setState({
          isLoading: false,
          isAuthenticated: false,
          accessToken: null,
          profile: null,
          roles: [],
          sessionExpired: false,
          error: message
        });
      }
    })();

    inFlightSyncRef.current = task;
    try {
      await task;
    } finally {
      inFlightSyncRef.current = null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    userManager
      .getUser()
      .then((user) => {
        if (mounted) {
          return syncBackendProfile(user);
        }
        return undefined;
      })
      .catch(() => {
        if (mounted) {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      });

    const handleUserLoaded = (user: OidcUser) => {
      syncBackendProfile(user);
    };

    const handleTokenExpired = () => {
      setAuthTokenHeader(null);
      setState({
        isLoading: false,
        isAuthenticated: false,
        accessToken: null,
        profile: null,
        roles: [],
        sessionExpired: true,
        error: "Your session has expired. Please sign in again."
      });
    };

    const handleUserUnloaded = () => {
      setAuthTokenHeader(null);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        isAuthenticated: false,
        accessToken: null,
        profile: null,
        roles: []
      }));
    };

    userManager.events.addUserLoaded(handleUserLoaded);
    userManager.events.addAccessTokenExpired(handleTokenExpired);
    userManager.events.addUserUnloaded(handleUserUnloaded);

    return () => {
      mounted = false;
      userManager.events.removeUserLoaded(handleUserLoaded);
      userManager.events.removeAccessTokenExpired(handleTokenExpired);
      userManager.events.removeUserUnloaded(handleUserUnloaded);
    };
  }, [syncBackendProfile, userManager]);

  const login = useCallback(
    async (redirectPath?: string) => {
      await userManager.signinRedirect({
        state: { redirectPath: redirectPath || "/organizer" }
      });
    },
    [userManager]
  );

  const completeLogin = useCallback(async () => {
    const user = await userManager.signinRedirectCallback();
    await syncBackendProfile(user);
    const customState = user.state as { redirectPath?: string } | undefined;
    return customState?.redirectPath || "/organizer";
  }, [syncBackendProfile, userManager]);

  const logout = useCallback(async () => {
    setAuthTokenHeader(null);
    await userManager.signoutRedirect();
  }, [userManager]);

  const hasRole = useCallback(
    (role: UserRole) => state.roles.includes(role),
    [state.roles]
  );

  const hasAnyRole = useCallback(
    (allowedRoles: UserRole[]) => allowedRoles.some((role) => state.roles.includes(role)),
    [state.roles]
  );

  const clearSessionExpired = useCallback(() => {
    setState((prev) => ({ ...prev, sessionExpired: false, error: null }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
    completeLogin,
    hasRole,
    hasAnyRole,
    clearSessionExpired
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

function axiosErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { status?: number; data?: { message?: string } } }).response;
    if (response?.data?.message) {
      return response.data.message;
    }
    if (response?.status) {
      return `Backend verification failed (HTTP ${response.status})`;
    }
  }
  return "Cannot reach EVENTORA backend at http://localhost:8080. Ensure Spring Boot is running.";
}
