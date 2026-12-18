export type UserRole = "CUSTOMER" | "ORGANIZER" | "ORGANIZER_EMPLOYEE" | "ADMIN";

export type UserStatus = "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

export interface IdentityProfile {
  id: string;
  oidcSubject: string;
  email: string;
  fullName: string;
  status: UserStatus;
  roles: UserRole[];
  organizerId: string | null;
  permissions: string[];
  createdAt: string;
}

export interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  profile: IdentityProfile | null;
  roles: UserRole[];
  sessionExpired: boolean;
  error: string | null;
}
