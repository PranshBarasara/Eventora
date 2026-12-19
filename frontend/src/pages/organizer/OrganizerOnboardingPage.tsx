import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OrganizerProfileForm } from "../../features/organizers/OrganizerProfileForm";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import { createOrganizerProfile } from "../../services/organizerService";
import type { OrganizerProfilePayload } from "../../types/organizer";

export function OrganizerOnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: OrganizerProfilePayload) => createOrganizerProfile(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(["organizer-profile"], created);
      navigate("/organizer/profile", { replace: true });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to create organizer profile.";
      setErrorMessage(msg);
    }
  });

  return (
    <OrganizerLayout
      title="Organizer Onboarding"
      subtitle="Complete your organization details to submit verification documents and start hosting events."
    >
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        {errorMessage && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </div>
        )}
        <OrganizerProfileForm
          submitLabel="Create Organization Profile"
          isSubmitting={createMutation.isPending}
          onSubmit={async (payload) => {
            await createMutation.mutateAsync(payload);
          }}
        />
      </div>
    </OrganizerLayout>
  );
}
