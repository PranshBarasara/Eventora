import { useEffect, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import { OrganizerProfileForm } from "../../features/organizers/OrganizerProfileForm";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import {
  fetchOrganizerLogoBlobUrl,
  fetchOrganizerProfile,
  updateOrganizerProfile,
  uploadOrganizerLogo
} from "../../services/organizerService";
import type { OrganizerProfilePayload } from "../../types/organizer";

export function OrganizerProfilePage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["organizer-profile"],
    queryFn: fetchOrganizerProfile,
    retry: false
  });

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (profileQuery.data?.hasLogo) {
      fetchOrganizerLogoBlobUrl()
        .then((url) => {
          createdUrl = url;
          if (active) {
            setLogoUrl(url);
          } else {
            URL.revokeObjectURL(url);
          }
        })
        .catch(() => {
          if (active) {
            setLogoUrl(null);
          }
        });
    } else {
      setLogoUrl(null);
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [profileQuery.data?.hasLogo, profileQuery.data?.updatedAt]);

  const updateMutation = useMutation({
    mutationFn: (payload: OrganizerProfilePayload) => updateOrganizerProfile(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(["organizer-profile"], updated);
      setFeedback({ type: "success", text: "Organization profile updated successfully." });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to update profile.";
      setFeedback({ type: "error", text: msg });
    }
  });

  const logoMutation = useMutation({
    mutationFn: (file: File) => uploadOrganizerLogo(file),
    onSuccess: (updated) => {
      queryClient.setQueryData(["organizer-profile"], updated);
      setFeedback({ type: "success", text: "Organization logo uploaded." });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to upload logo.";
      setFeedback({ type: "error", text: msg });
    }
  });

  const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      logoMutation.mutate(file);
    }
  };

  if (profileQuery.isLoading) {
    return (
      <OrganizerLayout title="Organization Profile">
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading organization profile...
        </div>
      </OrganizerLayout>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <OrganizerLayout title="Organization Profile">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">No Organization Profile Yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete organizer onboarding to set up your organization profile and submit verification documents.
          </p>
          <Link
            to="/organizer/onboarding"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Start Onboarding
          </Link>
        </div>
      </OrganizerLayout>
    );
  }

  const org = profileQuery.data;
  const isSuspended = org.status === "SUSPENDED";

  return (
    <OrganizerLayout
      title="Organization Profile"
      subtitle="Manage your organization details, branding, and verification status."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={org.organizationName}
                className="h-14 w-14 rounded-md border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-500">
                LOGO
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{org.organizationName}</h2>
                <StatusBadge tone={statusToTone(org.status)}>{org.status}</StatusBadge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{org.email}</p>
              {org.rejectionReason && (
                <p className="mt-1 text-xs text-red-600">Reason: {org.rejectionReason}</p>
              )}
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            {logoMutation.isPending ? "Uploading..." : "Upload Logo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={isSuspended || logoMutation.isPending}
              onChange={handleLogoChange}
              className="hidden"
            />
          </label>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <OrganizerProfileForm
            initialValues={{
              organizationName: org.organizationName,
              organizationType: org.organizationType,
              contactPerson: org.contactPerson,
              email: org.email,
              phone: org.phone,
              address: org.address,
              city: org.city,
              state: org.state,
              country: org.country,
              postalCode: org.postalCode,
              website: org.website ?? "",
              description: org.description ?? ""
            }}
            submitLabel="Save Profile Changes"
            isSubmitting={updateMutation.isPending}
            disabled={isSuspended}
            onSubmit={async (payload) => {
              await updateMutation.mutateAsync(payload);
            }}
          />
        </div>
      </div>
    </OrganizerLayout>
  );
}
