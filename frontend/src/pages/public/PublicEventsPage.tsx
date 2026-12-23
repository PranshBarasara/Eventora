import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
  Sparkles,
  GraduationCap,
  Music,
  Users,
  PartyPopper
} from "lucide-react";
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
        dateFrom: dateFrom
          ? new Date(`${dateFrom}T00:00:00Z`).toISOString()
          : undefined,
        dateTo: dateTo
          ? new Date(`${dateTo}T23:59:59Z`).toISOString()
          : undefined,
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

  const selectCategory = (id: string) => {
    setCategoryId(id);
    setPage(0);
  };

  const hasFilters = Boolean(
    query || categoryId || eventTypeId || city || dateFrom || dateTo
  );

  const pageData = eventsQuery.data;
  const events = pageData?.content ?? [];
  const categories = categoriesQuery.data ?? [];

  const quickCategoryIcons = [
    GraduationCap,
    Music,
    Users,
    PartyPopper
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">

        {/* PAGE INTRODUCTION */}
        <section>
          <div className="flex items-center gap-2 text-indigo-600">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Discover • Explore • Experience
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Discover Events
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Find exciting events happening around you. Explore workshops,
            festivals, tech events and much more. Your next experience
            is just a click away!
          </p>
        </section>

        {/* QUICK CATEGORY SHORTCUTS */}
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Explore by Category
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Choose a category to find events you are interested in.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => selectCategory("")}
              className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors ${
                categoryId === ""
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Events
            </button>

            {categories.map((category, index) => {
              const Icon =
                quickCategoryIcons[index % quickCategoryIcons.length];

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectCategory(category.id)}
                  className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold transition-colors ${
                    categoryId === category.id
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {category.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Search className="h-4 w-4 text-indigo-600" />
                Find Your Event
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Search by event name, location or use filters to narrow results.
              </p>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                Clear All Filters
              </button>
            )}
          </div>

          {/* MAIN SEARCH */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />

            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="What event are you looking for?"
              aria-label="Search events"
              className="w-full rounded-md border border-slate-300 py-3 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* ADVANCED FILTERS */}
          <details className="group rounded-md border border-slate-200 p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-700">
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                More Search Options
              </span>

              <span className="text-xs font-normal text-slate-500">
                Show / Hide
              </span>
            </summary>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Category
                </label>

                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setPage(0);
                  }}
                  aria-label="Filter by category"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Event Type
                </label>

                <select
                  value={eventTypeId}
                  onChange={(e) => {
                    setEventTypeId(e.target.value);
                    setPage(0);
                  }}
                  aria-label="Filter by event type"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All Event Types</option>

                  {(eventTypesQuery.data ?? []).map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  City
                </label>

                <input
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Enter city"
                  aria-label="Filter by city"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  From Date
                </label>

                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(0);
                  }}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  To Date
                </label>

                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(0);
                  }}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Sort Events
                </label>

                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as "date" | "latest");
                    setPage(0);
                  }}
                  aria-label="Sort events"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="date">Upcoming Date</option>
                  <option value="latest">Recently Published</option>
                </select>
              </div>
            </div>
          </details>
        </section>

        {/* EVENT RESULTS */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Available Events
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Choose an event to view its details and booking information.
              </p>
            </div>

            {pageData && (
              <span className="text-xs text-slate-500">
                {pageData.totalElements} events found
              </span>
            )}
          </div>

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
              <Search className="mx-auto h-8 w-8 text-slate-300" />

              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No Events Found
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                We couldn't find events matching your search.
                Try changing your filters.
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Show All Events
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <article
                    key={event.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-shadow hover:shadow-sm"
                  >
                    <div className="h-44 border-b border-slate-200 bg-slate-100">
                      {event.posterMediaId ? (
                        <img
                          src={getPublicEventMediaUrl(
                            event.slug,
                            event.posterMediaId
                          )}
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

                      <h2 className="mt-2.5 line-clamp-2 text-base font-bold text-slate-900">
                        {event.title}
                      </h2>

                      <div className="mt-3 space-y-2 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {new Date(event.startAt).toLocaleString()}
                          </span>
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
                          className="inline-flex w-full items-center justify-center rounded-md bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          View Event Details
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* PAGINATION */}
              {pageData && pageData.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
                  <span className="text-slate-600">
                    Page {pageData.number + 1} of {pageData.totalPages} (
                    {pageData.totalElements} events)
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={pageData.first}
                      onClick={() =>
                        setPage((p) => Math.max(0, p - 1))
                      }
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
        </section>
      </main>
    </div>
  );
}