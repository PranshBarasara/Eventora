import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { User, UserManager } from "oidc-client-ts";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../app/App";
import { AuthProvider } from "../features/auth/AuthContext";
import { apiClient } from "../services/apiClient";
import type { IdentityProfile } from "../types/auth";

function createMockUserManager(oidcUser: Partial<User> | null): UserManager {
  return {
    getUser: vi.fn().mockResolvedValue(oidcUser),
    signinRedirect: vi.fn().mockResolvedValue(undefined),
    signinRedirectCallback: vi.fn().mockResolvedValue(oidcUser),
    signoutRedirect: vi.fn().mockResolvedValue(undefined),
    events: {
      addUserLoaded: vi.fn(),
      removeUserLoaded: vi.fn(),
      addAccessTokenExpired: vi.fn(),
      removeAccessTokenExpired: vi.fn(),
      addUserUnloaded: vi.fn(),
      removeUserUnloaded: vi.fn()
    }
  } as unknown as UserManager;
}

describe("Phase 1 Auth & Routing", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("allows unauthenticated access to public home page", async () => {
    const manager = createMockUserManager(null);
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider managerOverride={manager}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Find your next unforgettable experience/i)).toBeInTheDocument();
  });

  it("redirects unauthenticated user from /organizer to /login", async () => {
    const manager = createMockUserManager(null);
    render(
      <MemoryRouter initialEntries={["/organizer"]}>
        <AuthProvider managerOverride={manager}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Sign in to EVENTORA/i)).toBeInTheDocument();
  });

  it("redirects organizer user attempting /admin to /access-denied", async () => {
    const manager = createMockUserManager({
      access_token: "mock-jwt-token",
      expired: false
    });

    const organizerProfile: IdentityProfile = {
      id: "11111111-1111-1111-1111-111111111111",
      oidcSubject: "org-sub",
      email: "organizer@eventora.local",
      fullName: "Olivia Organizer",
      status: "ACTIVE",
      roles: ["ORGANIZER"],
      organizerId: "11111111-1111-1111-1111-111111111111",
      permissions: ["MANAGE_EVENT_CONFIG", "VIEW_ATTENDEES", "SCAN_TICKETS", "VIEW_CHECKIN_RECORDS"],
      createdAt: "2026-01-01T00:00:00Z"
    };

    vi.spyOn(apiClient, "get").mockResolvedValueOnce({ data: organizerProfile });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AuthProvider managerOverride={manager}>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
    });
  });

  it("renders admin dashboard for authenticated ADMIN user", async () => {
    const manager = createMockUserManager({
      access_token: "mock-admin-jwt",
      expired: false
    });

    const adminProfile: IdentityProfile = {
      id: "22222222-2222-2222-2222-222222222222",
      oidcSubject: "admin-sub",
      email: "admin@eventora.local",
      fullName: "Alex Admin",
      status: "ACTIVE",
      roles: ["ADMIN"],
      organizerId: null,
      permissions: [],
      createdAt: "2026-01-01T00:00:00Z"
    };

    vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: adminProfile })
      .mockResolvedValueOnce({
        data: {
          pendingReviewCount: 0,
          approvedCount: 0,
          publishedCount: 0,
          rejectedCount: 0,
          changesRequestedCount: 0,
          events: []
        }
      });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/admin"]}>
          <AuthProvider managerOverride={manager}>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Event Verification & Review/i)).toBeInTheDocument();
      expect(screen.getByText(/Signed in as Alex Admin/i)).toBeInTheDocument();
    });
  });
});
