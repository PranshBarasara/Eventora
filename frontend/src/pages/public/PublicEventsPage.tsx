import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calendar, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import {
  getPublicEventMediaUrl,
  listPublicCategories,
  listPublicEventTypes,
  searchPublicEvents
} from "../../services/eventService";

export function PublicEventsPage() {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [eventTypeId, setEventTypeId] = useState("");
  const [city, setCity] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "latest">("date");
  const [page, setPage] = useState(0);

  const categoriesQuery = useQuery({
    queryKey: ["public-categories"],
    queryFn: listPublicCategories
  });

  const eventTypesQuery = useQuery({
    queryKey: ["public-event-types"],
    queryFn: listPublicEventTypes
  });

  const eventsQuery = useQuery({
    queryKey: [
      "public-events",
      query,
      categoryId,
      eventTypeId,
      city,
      dateFrom,
      dateTo,
      sortBy,
      page
    ],
    queryFn: () =>
      searchPublicEvents({
        query: query || undefined,
        categoryId: categoryId || undefined,
        eventTypeId: eventTypeId || undefined,
        city: city || undefined,
        dateFrom: dateFrom ? new Date(`${dateFrom}T00:00:00Z`).toISOString() : undefined,
        dateTo: dateTo ? new Date(`${dateTo}T23:59:59Z`).toISOString() : undefined,
        sortBy,
        page,
        size: 12
      })
  });

  const clearFilters = () => {
    setQuery("");
    setCategoryId("");
    setEventTypeId("");
    setCity("");
    setDateFrom("");
    setDateTo("");
    setSortBy("date");
    setPage(0);
  };

  const hasFilters = Boolean(query || categoryId || eventTypeId || city || dateFrom || dateTo);
  const pageData = eventsQuery.data;
  const events = pageData?.content ?? [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Discover Events</h1>
            <p className="mt-1 text-sm text-slate-600">
              Browse verified, published events across categories, cities, and event types.
            </p>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          )}
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Search &amp; Filters
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search title, venue, or description..."
                aria-label="Search events"
                className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by category"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Categories</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={eventTypeId}
              onChange={(e) => {
                setEventTypeId(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by event type"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Event Types</option>
              {(eventTypesQuery.data ?? []).map((et) => (
                <option key={et.id} value={et.id}>
                  {et.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(0);
              }}
              placeholder="City"
              aria-label="Filter by city"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as "date" | "latest");
                setPage(0);
              }}
              aria-label="Sort events"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="date">Upcoming Date</option>
              <option value="latest">Recently Published</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <label className="flex items-center gap-2">
              <span>From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(0);
                }}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(0);
                }}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
          </div>
        </section>

        {eventsQuery.isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading published events...
          </div>
        ) : eventsQuery.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Unable to load events right now.
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
            <h2 className="text-base font-semibold text-slate-900">No published events found</h2>
            <p className="mt-1 text-sm text-slate-600">
              Try adjusting your search query or clearing active filters.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-shadow hover:shadow-sm"
                >
                  <div className="h-44 bg-slate-100 border-b border-slate-200">
                    {event.posterMediaId ? (
                      <img
                        src={getPublicEventMediaUrl(event.slug, event.posterMediaId)}
                        alt={event.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-medium text-slate-400">
                        {event.categoryName}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">
                        {event.categoryName}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                        {event.customEventTypeLabel || event.eventTypeName}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-base font-bold text-slate-900 line-clamp-2">
                      {event.title}
                    </h2>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{new Date(event.startAt).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {event.venueName}, {event.city}
                        </span>
                      </div>
                    </div>
                    <div className="mt-auto pt-4">
                      <Link
                        to={`/events/${event.slug}`}
                        className="inline-flex w-full items-center justify-center rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {pageData && pageData.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
                <span className="text-slate-600">
                  Page {pageData.number + 1} of {pageData.totalPages} ({pageData.totalElements}{" "}
                  events)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pageData.first}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pageData.last}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
