import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Calendar, Globe, MapPin, Ticket } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { SeatMapPreview } from "../../components/SeatMapPreview";
import { getPublicEventBySlug, getPublicEventMediaUrl } from "../../services/eventService";
import { getPublicEventSeating } from "../../services/venueService";

export function PublicEventDetailPage() {
  const { slug } = useParams<{ slug: string }>();

  const eventQuery = useQuery({
    queryKey: ["public-event-detail", slug],
    queryFn: () => getPublicEventBySlug(slug!),
    enabled: Boolean(slug)
  });

  const event = eventQuery.data;

  const seatingQuery = useQuery({
    queryKey: ["public-event-seating", event?.id],
    queryFn: () => getPublicEventSeating(event!.id),
    enabled: Boolean(event?.id && event.seatingMode !== "GENERAL_ADMISSION")
  });

  const poster = event?.media.find((m) => m.mediaType === "POSTER");

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover Events
        </Link>

        {eventQuery.isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading event details...
          </div>
        ) : !event ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
            <h1 className="text-lg font-bold text-red-900">Event not available</h1>
            <p className="mt-1 text-sm text-red-700">
              This event may not exist or is not currently published.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              {poster && (
                <img
                  src={getPublicEventMediaUrl(event.slug, poster.id)}
                  alt={event.title}
                  className="h-72 w-full object-cover border-b border-slate-200"
                />
              )}
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded bg-indigo-50 px-2.5 py-1 text-indigo-700">
                    {event.categoryName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-800">
                    {event.customEventTypeLabel || event.eventTypeName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-700">
                    {event.language}
                  </span>
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {event.title}
                </h1>

                <div className="grid gap-4 border-y border-slate-200 py-4 sm:grid-cols-3 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Date &amp; Time</div>
                      <div className="text-xs text-slate-600">
                        {new Date(event.startAt).toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500">Timezone: {event.timezone}</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">{event.venueName}</div>
                      <div className="text-xs text-slate-600">
                        {event.address}, {event.city}, {event.state}, {event.country}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Organized By</div>
                      <div className="text-xs text-slate-600">{event.organizerName}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-slate-900">About This Event</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                    {event.description}
                  </p>
                </div>

                {event.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {event.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="rounded-md border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-sm text-slate-700">
                    <Ticket className="h-5 w-5 text-indigo-600" />
                    <div>
                      <div className="font-semibold text-slate-900">
                        Seating Model: {event.seatingMode}
                      </div>
                      <div className="text-xs text-slate-500">
                        Ticket selection and guest checkout will be enabled when ticketing is
                        configured.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Globe className="h-4 w-4" />
                    Public Verified Listing
                  </div>
                </div>

                {seatingQuery.data?.layout && (
                  <div className="space-y-2 pt-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      Venue Seating Map ({seatingQuery.data.layout.name} v
                      {seatingQuery.data.layout.versionNumber})
                    </h2>
                    <SeatMapPreview layout={seatingQuery.data.layout} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
