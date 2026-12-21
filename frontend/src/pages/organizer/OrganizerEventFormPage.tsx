import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import { EventWizard } from "../../features/events/EventWizard";
import { getOrganizerEvent } from "../../services/eventService";

export function OrganizerEventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const eventQuery = useQuery({
    queryKey: ["organizer-event", id],
    queryFn: () => getOrganizerEvent(id!),
    enabled: isEdit
  });

  return (
    <OrganizerLayout
      title={isEdit ? "Edit Event" : "Create Event"}
      subtitle={
        isEdit
          ? "Update your event details, media, and configuration."
          : "Complete the steps below to create and submit a new event."
      }
    >
      {isEdit && eventQuery.isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading event details...
        </div>
      ) : isEdit && eventQuery.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Unable to load this event.
        </div>
      ) : (
        <EventWizard existingEvent={eventQuery.data} />
      )}
    </OrganizerLayout>
  );
}
