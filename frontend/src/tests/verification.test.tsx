import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import * as adminReviewService from "../services/adminReviewService";

vi.mock("../features/auth/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    profile: {
      id: "admin-1",
      email: "admin@eventora.local",
      fullName: "Platform Admin",
      roles: ["ADMIN"],
      status: "ACTIVE"
    },
    hasRole: (r: string) => r === "ADMIN",
    hasAnyRole: (roles: string[]) => roles.includes("ADMIN"),
    logout: vi.fn()
  })
}));

describe("Phase 4 Admin Verification UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders admin review queue counts and submissions", async () => {
    vi.spyOn(adminReviewService, "getAdminReviewQueue").mockResolvedValue({
      pendingReviewCount: 2,
      approvedCount: 1,
      publishedCount: 3,
      rejectedCount: 0,
      changesRequestedCount: 1,
      events: [
        {
          eventId: "evt-99",
          title: "Robotics Expo 2027",
          slug: "robotics-expo-2027",
          organizerId: "org-1",
          organizerName: "Tech Guild",
          categoryName: "Technology",
          eventTypeName: "Exhibition & Expo",
          customEventTypeLabel: null,
          city: "Bengaluru",
          country: "India",
          startAt: "2027-03-10T10:00:00Z",
          status: "PENDING_REVIEW",
          submittedAt: "2027-01-05T10:00:00Z",
          reviewedAt: null,
          publishedAt: null
        }
      ]
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminDashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Robotics Expo 2027")).toBeInTheDocument();
    expect(screen.getByText("Tech Guild")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Inspect/i })).toHaveAttribute(
      "href",
      "/admin/events/evt-99/review"
    );
  });
});
