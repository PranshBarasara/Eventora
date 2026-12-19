import { useQuery } from "@tanstack/react-query";
import { Building2, FileText, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import { useAuth } from "../../features/auth/AuthContext";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import {
  fetchOrganizerDocuments,
  fetchOrganizerEmployees,
  fetchOrganizerProfile
} from "../../services/organizerService";

export function OrganizerDashboardPage() {
  const { profile, hasRole } = useAuth();
  const isOwner = hasRole("ORGANIZER");

  const orgProfileQuery = useQuery({
    queryKey: ["organizer-profile"],
    queryFn: fetchOrganizerProfile,
    enabled: isOwner,
    retry: false
  });

  const docsQuery = useQuery({
    queryKey: ["organizer-documents"],
    queryFn: fetchOrganizerDocuments,
    enabled: isOwner && Boolean(orgProfileQuery.data)
  });

  const teamQuery = useQuery({
    queryKey: ["organizer-employees"],
    queryFn: fetchOrganizerEmployees,
    enabled: isOwner
  });

  return (
    <OrganizerLayout
      title="Organizer Overview"
      subtitle={`Authenticated as ${profile?.fullName} (${profile?.email})`}
    >
      {isOwner && orgProfileQuery.isError && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold text-amber-900">Complete Your Organization Onboarding</h2>
          <p className="mt-1 text-xs text-amber-800">
            Create your organization profile and upload verification documents before publishing events.
          </p>
          <Link
            to="/organizer/onboarding"
            className="mt-3 inline-block rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Start Onboarding
          </Link>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Organization Status</span>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3">
            {orgProfileQuery.data ? (
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-slate-900">
                  {orgProfileQuery.data.organizationName}
                </span>
                <StatusBadge tone={statusToTone(orgProfileQuery.data.status)}>
                  {orgProfileQuery.data.status}
                </StatusBadge>
              </div>
            ) : (
              <span className="text-sm text-slate-600">
                {isOwner ? "Not submitted" : "Staff scoped"}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Verification Documents</span>
            <FileText className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {isOwner ? (docsQuery.data?.length ?? 0) : "—"}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Team Members</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {isOwner
              ? `${(teamQuery.data ?? []).filter((e) => e.status === "ACTIVE").length} / 3`
              : "Staff"}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Effective Permissions</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {profile?.permissions.map((perm) => (
            <li
              key={perm}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {perm}
            </li>
          ))}
        </ul>
      </div>
    </OrganizerLayout>
  );
}
