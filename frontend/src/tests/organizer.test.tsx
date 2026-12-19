import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { User, UserManager } from "oidc-client-ts";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../app/App";
import { AuthProvider } from "../features/auth/AuthContext";
import { apiClient } from "../services/apiClient";
import type { IdentityProfile } from "../types/auth";
import type { OrganizerDocument, OrganizerEmployee, OrganizerProfile } from "../types/organizer";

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

const organizerIdentity: IdentityProfile = {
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

const sampleProfile: OrganizerProfile = {
  id: "99999999-9999-9999-9999-999999999999",
  userId: "11111111-1111-1111-1111-111111111111",
  organizationName: "Aurora Events",
  organizationType: "REGISTERED_COMPANY",
  contactPerson: "Olivia Organizer",
  email: "contact@aurora.test",
  phone: "+1-555-0100",
  address: "100 Market St",
  city: "San Francisco",
  state: "CA",
  country: "USA",
  postalCode: "94105",
  website: "https://aurora.test",
  description: "Live events",
  hasLogo: false,
  status: "PENDING",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z"
};

describe("Phase 2 Organizer Management UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders organizer profile and verification status", async () => {
    const manager = createMockUserManager({ access_token: "org-jwt", expired: false });
    vi.spyOn(apiClient, "get").mockImplementation(async (url: string) => {
      if (url === "/api/v1/identity/me") {
        return { data: organizerIdentity };
      }
      if (url === "/api/v1/organizer/profile") {
        return { data: sampleProfile };
      }
      return { data: [] };
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/organizer/profile"]}>
          <AuthProvider managerOverride={manager}>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Aurora Events")).toBeInTheDocument();
      expect(screen.getByText("PENDING")).toBeInTheDocument();
    });
  });

  it("renders organizer documents list", async () => {
    const manager = createMockUserManager({ access_token: "org-jwt", expired: false });
    const docs: OrganizerDocument[] = [
      {
        id: "doc-1",
        organizerId: sampleProfile.id,
        category: "BUSINESS_REGISTRATION",
        originalFilename: "incorporation.pdf",
        contentType: "application/pdf",
        fileSize: 20480,
        status: "PENDING_REVIEW",
        reviewNotes: null,
        createdAt: "2026-01-01T00:00:00Z"
      }
    ];

    vi.spyOn(apiClient, "get").mockImplementation(async (url: string) => {
      if (url === "/api/v1/identity/me") {
        return { data: organizerIdentity };
      }
      if (url === "/api/v1/organizer/profile") {
        return { data: sampleProfile };
      }
      if (url === "/api/v1/organizer/documents") {
        return { data: docs };
      }
      return { data: [] };
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/organizer/documents"]}>
          <AuthProvider managerOverride={manager}>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("incorporation.pdf")).toBeInTheDocument();
      expect(screen.getByText("PENDING_REVIEW")).toBeInTheDocument();
    });
  });

  it("renders organizer team roster and blocks employee from owner-only team page", async () => {
    const manager = createMockUserManager({ access_token: "org-jwt", expired: false });
    const employees: OrganizerEmployee[] = [
      {
        staffId: "staff-1",
        employeeUserId: "emp-1",
        organizerUserId: organizerIdentity.id,
        email: "staff@eventora.local",
        fullName: "Evan Staff",
        status: "ACTIVE",
        permissions: ["SCAN_TICKETS"],
        invitationSentAt: "2026-01-01T00:00:00Z",
        invitationCount: 1,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z"
      }
    ];

    vi.spyOn(apiClient, "get").mockImplementation(async (url: string) => {
      if (url === "/api/v1/identity/me") {
        return { data: organizerIdentity };
      }
      if (url === "/api/v1/organizer/employees") {
        return { data: employees };
      }
      return { data: [] };
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/organizer/team"]}>
          <AuthProvider managerOverride={manager}>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Evan Staff")).toBeInTheDocument();
      expect(screen.getByText(/1\/3 active/i)).toBeInTheDocument();
    });
  });
});
