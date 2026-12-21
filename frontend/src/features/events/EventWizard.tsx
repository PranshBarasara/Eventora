import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  MapPin,
  Save,
  Send,
  Settings,
  Tag,
  Trash2,
  Upload
} from "lucide-react";
import {
  createOrganizerEvent,
  deleteEventMedia,
  downloadEventDocument,
  listPublicCategories,
  listPublicEventTypes,
  submitOrganizerEventForReview,
  updateOrganizerEvent,
  uploadEventDocument,
  uploadEventMedia
} from "../../services/eventService";
import type {
  EventMediaType,
  OrganizerEvent,
  SaveEventPayload,
  SeatingMode
} from "../../types/event";

const STEPS = [
  { id: 1, label: "Basic Details", icon: Tag },
  { id: 2, label: "Schedule", icon: Calendar },
  { id: 3, label: "Location", icon: MapPin },
  { id: 4, label: "Media & Docs", icon: ImageIcon },
  { id: 5, label: "Configuration", icon: Settings },
  { id: 6, label: "Preview", icon: Check }
] as const;

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
  "Australia/Sydney"
];

function toDateTimeLocalValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function EventWizard({ existingEvent }: { existingEvent?: OrganizerEvent }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [eventId, setEventId] = useState<string | undefined>(existingEvent?.id);
  const [currentEvent, setCurrentEvent] = useState<OrganizerEvent | undefined>(existingEvent);

  const [title, setTitle] = useState(existingEvent?.title ?? "");
  const [description, setDescription] = useState(existingEvent?.description ?? "");
  const [categoryId, setCategoryId] = useState(existingEvent?.categoryId ?? "");
  const [eventTypeId, setEventTypeId] = useState(existingEvent?.eventTypeId ?? "");
  const [eventTypeSearch, setEventTypeSearch] = useState("");
  const [customEventTypeLabel, setCustomEventTypeLabel] = useState(
    existingEvent?.customEventTypeLabel ?? ""
  );
  const [language, setLanguage] = useState(existingEvent?.language ?? "English");
  const [tagsInput, setTagsInput] = useState(existingEvent?.tags.join(", ") ?? "");

  const [startLocal, setStartLocal] = useState(toDateTimeLocalValue(existingEvent?.startAt));
  const [endLocal, setEndLocal] = useState(toDateTimeLocalValue(existingEvent?.endAt));
  const [timezone, setTimezone] = useState(existingEvent?.timezone ?? "Asia/Kolkata");

  const [venueName, setVenueName] = useState(existingEvent?.venueName ?? "");
  const [address, setAddress] = useState(existingEvent?.address ?? "");
  const [city, setCity] = useState(existingEvent?.city ?? "");
  const [stateName, setStateName] = useState(existingEvent?.state ?? "");
  const [country, setCountry] = useState(existingEvent?.country ?? "India");
  const [latitude, setLatitude] = useState(
    existingEvent?.latitude !== null && existingEvent?.latitude !== undefined
      ? String(existingEvent.latitude)
      : ""
  );
  const [longitude, setLongitude] = useState(
    existingEvent?.longitude !== null && existingEvent?.longitude !== undefined
      ? String(existingEvent.longitude)
      : ""
  );

  const [seatingMode, setSeatingMode] = useState<SeatingMode>(
    existingEvent?.seatingMode ?? "GENERAL_ADMISSION"
  );
  const [initialTicketSetup, setInitialTicketSetup] = useState(
    existingEvent?.initialTicketSetup ?? ""
  );
  const [registrationRequirements, setRegistrationRequirements] = useState(
    existingEvent?.registrationRequirements ?? ""
  );

  const [docType, setDocType] = useState("VENUE_PROOF");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["public-categories"],
    queryFn: listPublicCategories
  });

  const eventTypesQuery = useQuery({
    queryKey: ["public-event-types"],
    queryFn: listPublicEventTypes
  });

  const categories = categoriesQuery.data ?? [];
  const eventTypes = eventTypesQuery.data ?? [];

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (!eventTypeId && eventTypes.length > 0) {
      setEventTypeId(eventTypes[0].id);
    }
  }, [eventTypes, eventTypeId]);

  const selectedEventType = eventTypes.find((et) => et.id === eventTypeId);
  const isOtherEventType = selectedEventType?.code === "OTHER";

  const filteredEventTypes = eventTypes.filter((et) =>
    et.name.toLowerCase().includes(eventTypeSearch.trim().toLowerCase())
  );

  const buildPayload = (): SaveEventPayload | null => {
    if (!title.trim() || !description.trim()) {
      setError("Event title and description are required.");
      return null;
    }
    if (!categoryId || !eventTypeId) {
      setError("Please select both an event category and an event type.");
      return null;
    }
    if (isOtherEventType && !customEventTypeLabel.trim()) {
      setError("Please enter a custom event type name when 'Other' is selected.");
      return null;
    }
    if (!startLocal || !endLocal) {
      setError("Start date/time and end date/time are required.");
      return null;
    }
    const startDate = new Date(startLocal);
    const endDate = new Date(endLocal);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError("Please provide valid start and end dates.");
      return null;
    }
    if (endDate <= startDate) {
      setError("Event end time must be after start time.");
      return null;
    }
    if (!venueName.trim() || !address.trim() || !city.trim() || !stateName.trim() || !country.trim()) {
      setError("Venue name, address, city, state, and country are required.");
      return null;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    return {
      title: title.trim(),
      description: description.trim(),
      categoryId,
      eventTypeId,
      customEventTypeLabel: isOtherEventType ? customEventTypeLabel.trim() : null,
      language: language.trim() || "English",
      tags,
      startAt: startDate.toISOString(),
      endAt: endDate.toISOString(),
      timezone: timezone.trim() || "UTC",
      venueName: venueName.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      country: country.trim(),
      latitude: latitude.trim() ? Number(latitude) : null,
      longitude: longitude.trim() ? Number(longitude) : null,
      seatingMode,
      initialTicketSetup: initialTicketSetup.trim() || null,
      registrationRequirements: registrationRequirements.trim() || null
    };
  };

  const handleSaveDraft = async (): Promise<OrganizerEvent | null> => {
    setError(null);
    setNotice(null);
    const payload = buildPayload();
    if (!payload) return null;

    setSaving(true);
    try {
      const saved = eventId
        ? await updateOrganizerEvent(eventId, payload)
        : await createOrganizerEvent(payload);
      setEventId(saved.id);
      setCurrentEvent(saved);
      await queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
      setNotice("Event draft saved.");
      return saved;
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save event draft.";
      setError(msg);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForReview = async () => {
    const saved = await handleSaveDraft();
    if (!saved) return;
    setSaving(true);
    try {
      const submitted = await submitOrganizerEventForReview(saved.id);
      await queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
      navigate(`/organizer/events/${submitted.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to submit event for review.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleMediaUpload = async (mediaType: EventMediaType, file: File | undefined) => {
    if (!file) return;
    setError(null);
    let targetId = eventId;
    if (!targetId) {
      const saved = await handleSaveDraft();
      if (!saved) return;
      targetId = saved.id;
    }
    setUploading(true);
    try {
      const uploaded = await uploadEventMedia(targetId, mediaType, file);
      setCurrentEvent((prev) => {
        if (!prev) return prev;
        const filtered =
          mediaType === "POSTER" || mediaType === "COVER"
            ? prev.media.filter((m) => m.mediaType !== mediaType)
            : prev.media;
        return { ...prev, media: [...filtered, uploaded] };
      });
      setNotice(`${mediaType} uploaded successfully.`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to upload media.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!eventId) return;
    setUploading(true);
    try {
      await deleteEventMedia(eventId, mediaId);
      setCurrentEvent((prev) =>
        prev ? { ...prev, media: prev.media.filter((m) => m.id !== mediaId) } : prev
      );
      setNotice("Media removed.");
    } catch {
      setError("Failed to delete media.");
    } finally {
      setUploading(false);
    }
  };

  const handleDocumentUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    let targetId = eventId;
    if (!targetId) {
      const saved = await handleSaveDraft();
      if (!saved) return;
      targetId = saved.id;
    }
    setUploading(true);
    try {
      const uploaded = await uploadEventDocument(targetId, docType, file);
      setCurrentEvent((prev) =>
        prev ? { ...prev, documents: [uploaded, ...prev.documents] } : prev
      );
      setNotice("Supporting document uploaded.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to upload document.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? "";

  return (
    <div className="space-y-6">
      <nav aria-label="Wizard steps" className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {STEPS.map((item) => {
          const Icon = item.icon;
          const active = step === item.id;
          const completed = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : completed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {item.id}. {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Step 1: Basic Details</h2>

            <div>
              <label htmlFor="event-title" className="block text-sm font-medium text-slate-700">
                Event Title *
              </label>
              <input
                id="event-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. National Tech & Innovation Summit 2027"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="event-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description *
              </label>
              <textarea
                id="event-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the event agenda, speakers, highlights, and what attendees can expect."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="event-category"
                  className="block text-sm font-medium text-slate-700"
                >
                  Discovery Category *
                </label>
                <select
                  id="event-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="event-type" className="block text-sm font-medium text-slate-700">
                  Event Type *
                </label>
                <input
                  type="text"
                  value={eventTypeSearch}
                  onChange={(e) => setEventTypeSearch(e.target.value)}
                  placeholder="Filter event types..."
                  aria-label="Filter event types"
                  className="mt-1 mb-1.5 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <select
                  id="event-type"
                  value={eventTypeId}
                  onChange={(e) => setEventTypeId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {filteredEventTypes.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isOtherEventType && (
              <div>
                <label
                  htmlFor="custom-event-type"
                  className="block text-sm font-medium text-slate-700"
                >
                  Custom Event Type Name *
                </label>
                <input
                  id="custom-event-type"
                  type="text"
                  value={customEventTypeLabel}
                  onChange={(e) => setCustomEventTypeLabel(e.target.value)}
                  placeholder="Specify your event type"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="event-language"
                  className="block text-sm font-medium text-slate-700"
                >
                  Language *
                </label>
                <input
                  id="event-language"
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="event-tags" className="block text-sm font-medium text-slate-700">
                  Tags (comma-separated)
                </label>
                <input
                  id="event-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="ai, cloud, networking"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Step 2: Schedule</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="event-start" className="block text-sm font-medium text-slate-700">
                  Start Date &amp; Time *
                </label>
                <input
                  id="event-start"
                  type="datetime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="event-end" className="block text-sm font-medium text-slate-700">
                  End Date &amp; Time *
                </label>
                <input
                  id="event-end"
                  type="datetime-local"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="event-timezone" className="block text-sm font-medium text-slate-700">
                IANA Time Zone *
              </label>
              <select
                id="event-timezone"
                value={COMMON_TIMEZONES.includes(timezone) ? timezone : "CUSTOM"}
                onChange={(e) => {
                  if (e.target.value !== "CUSTOM") setTimezone(e.target.value);
                }}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
                <option value="CUSTOM">Other IANA Zone...</option>
              </select>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                aria-label="IANA Time Zone Identifier"
                className="mt-2 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Step 3: Location</h2>
            <div>
              <label htmlFor="event-venue" className="block text-sm font-medium text-slate-700">
                Venue Name *
              </label>
              <input
                id="event-venue"
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="e.g. Grand Convention Auditorium"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="event-address" className="block text-sm font-medium text-slate-700">
                Full Address *
              </label>
              <input
                id="event-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="event-city" className="block text-sm font-medium text-slate-700">
                  City *
                </label>
                <input
                  id="event-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="event-state" className="block text-sm font-medium text-slate-700">
                  State *
                </label>
                <input
                  id="event-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="event-country" className="block text-sm font-medium text-slate-700">
                  Country *
                </label>
                <input
                  id="event-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="event-lat" className="block text-sm font-medium text-slate-700">
                  Latitude (optional)
                </label>
                <input
                  id="event-lat"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="event-lng" className="block text-sm font-medium text-slate-700">
                  Longitude (optional)
                </label>
                <input
                  id="event-lng"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Step 4: Media &amp; Supporting Documents
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {eventId
                  ? "Upload poster, cover image, gallery photos, and venue proof documents."
                  : "Uploading a file will automatically save your event draft first."}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {(["POSTER", "COVER", "GALLERY"] as EventMediaType[]).map((mType) => (
                <label
                  key={mType}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:bg-slate-100"
                >
                  <Upload className="h-5 w-5 text-slate-500" />
                  <span className="mt-2 text-xs font-semibold text-slate-800">
                    Upload {mType}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">PNG, JPEG, WEBP</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={(e) => handleMediaUpload(mType, e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              ))}
            </div>

            {currentEvent && currentEvent.media.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Uploaded Media
                </h3>
                <ul className="divide-y divide-slate-200 rounded-md border border-slate-200">
                  {currentEvent.media.map((m) => (
                    <li key={m.id} className="flex items-center justify-between px-3 py-2 text-sm">
                      <div>
                        <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {m.mediaType}
                        </span>
                        <span className="text-slate-800">{m.originalFilename}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(m.id)}
                        className="text-red-600 hover:text-red-700"
                        aria-label={`Remove ${m.originalFilename}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Supporting Documents</h3>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="VENUE_PROOF">Venue Booking Proof</option>
                  <option value="AUDITORIUM_BILL">Auditorium / Hall Bill</option>
                  <option value="SUPPORTING_DOCUMENT">Other Supporting Evidence</option>
                </select>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <FileText className="h-4 w-4" />
                  Choose PDF / Image
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    disabled={uploading}
                    onChange={(e) => handleDocumentUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              </div>

              {currentEvent && currentEvent.documents.length > 0 && (
                <ul className="divide-y divide-slate-200 rounded-md border border-slate-200">
                  {currentEvent.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between px-3 py-2 text-sm"
                    >
                      <div>
                        <span className="mr-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {doc.documentType}
                        </span>
                        <span className="text-slate-800">{doc.originalFilename}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadEventDocument(currentEvent.id, doc.id, doc.originalFilename)
                        }
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        Download
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Step 5: Event Configuration
            </h2>
            <div>
              <label htmlFor="seating-mode" className="block text-sm font-medium text-slate-700">
                Seating &amp; Ticketing Model *
              </label>
              <select
                id="seating-mode"
                value={seatingMode}
                onChange={(e) => setSeatingMode(e.target.value as SeatingMode)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="GENERAL_ADMISSION">
                  Without Seat Selection (General Admission)
                </option>
                <option value="RESERVED_SEATING">
                  Based on Seat (Reserved Seating Map)
                </option>
                <option value="HYBRID">
                  Hybrid (Both General Admission &amp; Reserved Seating)
                </option>
              </select>
            </div>
            <div>
              <label
                htmlFor="initial-ticket-setup"
                className="block text-sm font-medium text-slate-700"
              >
                Initial Ticket Setup Notes
              </label>
              <textarea
                id="initial-ticket-setup"
                rows={3}
                value={initialTicketSetup}
                onChange={(e) => setInitialTicketSetup(e.target.value)}
                placeholder="e.g. General: 300 seats, VIP: 50 seats (configured in Ticket Setup)"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="registration-requirements"
                className="block text-sm font-medium text-slate-700"
              >
                Registration Requirements
              </label>
              <textarea
                id="registration-requirements"
                rows={3}
                value={registrationRequirements}
                onChange={(e) => setRegistrationRequirements(e.target.value)}
                placeholder="e.g. Government ID required at check-in"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Step 6: Event Preview</h2>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">{title || "Untitled Event"}</h3>
                <div className="flex gap-2 text-xs">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                    {selectedCategoryName || "Category"}
                  </span>
                  <span className="rounded bg-slate-200 px-2 py-0.5 font-medium text-slate-800">
                    {isOtherEventType
                      ? customEventTypeLabel || "Other"
                      : selectedEventType?.name || "Event Type"}
                  </span>
                </div>
              </div>
              <p className="text-slate-700 whitespace-pre-line">{description}</p>
              <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2 text-xs text-slate-600">
                <div>
                  <span className="font-semibold text-slate-800">Schedule:</span> {startLocal} to{" "}
                  {endLocal} ({timezone})
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Venue:</span> {venueName},{" "}
                  {address}, {city}, {stateName}, {country}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Seating Mode:</span>{" "}
                  {seatingMode}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Language:</span> {language}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          {step < 6 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(6, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmitForReview}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Submit for Review
          </button>
        </div>
      </div>
    </div>
  );
}
