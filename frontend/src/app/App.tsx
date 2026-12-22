import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../features/auth/AuthContext";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import { AdminEventReviewDetailPage } from "../pages/admin/AdminEventReviewDetailPage";
import { OrganizerDashboardPage } from "../pages/organizer/OrganizerDashboardPage";
import { OrganizerDocumentsPage } from "../pages/organizer/OrganizerDocumentsPage";
import { OrganizerEventDetailPage } from "../pages/organizer/OrganizerEventDetailPage";
import { OrganizerEventFormPage } from "../pages/organizer/OrganizerEventFormPage";
import { OrganizerEventsPage } from "../pages/organizer/OrganizerEventsPage";
import { OrganizerOnboardingPage } from "../pages/organizer/OrganizerOnboardingPage";
import { OrganizerProfilePage } from "../pages/organizer/OrganizerProfilePage";
import { OrganizerTeamPage } from "../pages/organizer/OrganizerTeamPage";
import { OrganizerVenuesPage } from "../pages/organizer/OrganizerVenuesPage";
import { SeatingLayoutBuilderPage } from "../pages/organizer/SeatingLayoutBuilderPage";
import { AccessDeniedPage } from "../pages/public/AccessDeniedPage";
import { AuthCallbackPage } from "../pages/public/AuthCallbackPage";
import { HomePage } from "../pages/public/HomePage";
import { LoginPage } from "../pages/public/LoginPage";
import { PublicEventDetailPage } from "../pages/public/PublicEventDetailPage";
import { PublicEventsPage } from "../pages/public/PublicEventsPage";

const queryClient = new QueryClient();

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/events" element={<PublicEventsPage />} />
      <Route path="/events/:slug" element={<PublicEventDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/organizer/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/access-denied" element={<AccessDeniedPage />} />

      <Route element={<ProtectedRoute allowedRoles={["ORGANIZER", "ORGANIZER_EMPLOYEE"]} />}>
        <Route path="/organizer" element={<OrganizerDashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["ORGANIZER"]} />}>
        <Route path="/organizer/onboarding" element={<OrganizerOnboardingPage />} />
        <Route path="/organizer/profile" element={<OrganizerProfilePage />} />
        <Route path="/organizer/documents" element={<OrganizerDocumentsPage />} />
        <Route path="/organizer/team" element={<OrganizerTeamPage />} />
        <Route path="/organizer/events" element={<OrganizerEventsPage />} />
        <Route path="/organizer/events/create" element={<OrganizerEventFormPage />} />
        <Route path="/organizer/events/:id" element={<OrganizerEventDetailPage />} />
        <Route path="/organizer/events/:id/edit" element={<OrganizerEventFormPage />} />
        <Route path="/organizer/venues" element={<OrganizerVenuesPage />} />
        <Route path="/organizer/venues/:venueId/layouts" element={<SeatingLayoutBuilderPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/events/review" element={<AdminDashboardPage />} />
        <Route path="/admin/events/:id/review" element={<AdminEventReviewDetailPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
