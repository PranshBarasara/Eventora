import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Grid3x3, MapPin, Pencil, Plus, Users } from "lucide-react";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import {
  createOrganizerVenue,
  listOrganizerVenues,
  updateOrganizerVenue
} from "../../services/venueService";
import type { Venue } from "../../types/venue";

export function OrganizerVenuesPage() {
  const queryClient = useQueryClient();
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("India");
  const [postalCode, setPostalCode] = useState("");
  const [capacity, setCapacity] = useState("250");
  const [facilitiesInput, setFacilitiesInput] = useState("Parking, Wheelchair Access, AC");
  const [error, setError] = useState<string | null>(null);

  const venuesQuery = useQuery({
    queryKey: ["organizer-venues"],
    queryFn: listOrganizerVenues
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        country: country.trim(),
        postalCode: postalCode.trim() || null,
        capacity: Number(capacity),
        facilities: facilitiesInput
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean)
      };
      return editingVenue
        ? updateOrganizerVenue(editingVenue.id, payload)
        : createOrganizerVenue(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-venues"] });
      setShowForm(false);
      setEditingVenue(null);
      setError(null);
    },
    onError: (err: unknown) => {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Unable to save venue."
      );
    }
  });

  const openCreate = () => {
    setEditingVenue(null);
    setName("");
    setAddress("");
    setCity("");
    setStateName("");
    setCountry("India");
    setPostalCode("");
    setCapacity("250");
    setFacilitiesInput("Parking, Wheelchair Access, AC");
    setError(null);
    setShowForm(true);
  };

  const openEdit = (v: Venue) => {
    setEditingVenue(v);
    setName(v.name);
    setAddress(v.address);
    setCity(v.city);
    setStateName(v.state);
    setCountry(v.country);
    setPostalCode(v.postalCode ?? "");
    setCapacity(String(v.capacity));
    setFacilitiesInput(v.facilities.join(", "));
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !city.trim() || !stateName.trim() || !country.trim()) {
      setError("All required venue fields must be filled.");
      return;
    }
    if (!Number.isFinite(Number(capacity)) || Number(capacity) < 1) {
      setError("Capacity must be at least 1.");
      return;
    }
    saveMutation.mutate();
  };

  const venues = venuesQuery.data ?? [];

  return (
    <OrganizerLayout
      title="Venues & Seating Layouts"
      subtitle="Create physical venues and configure standard or custom row seating maps."
    >
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {venues.length} {venues.length === 1 ? "venue" : "venues"} configured
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Add Venue
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingVenue ? `Edit Venue: ${editingVenue.name}` : "Create Venue"}
          </h2>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="venue-name" className="block text-xs font-semibold text-slate-700">
                Venue Name *
              </label>
              <input
                id="venue-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="venue-capacity" className="block text-xs font-semibold text-slate-700">
                Total Capacity *
              </label>
              <input
                id="venue-capacity"
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="venue-address" className="block text-xs font-semibold text-slate-700">
              Street Address *
            </label>
            <input
              id="venue-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="venue-city" className="block text-xs font-semibold text-slate-700">
                City *
              </label>
              <input
                id="venue-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="venue-state" className="block text-xs font-semibold text-slate-700">
                State *
              </label>
              <input
                id="venue-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="venue-country" className="block text-xs font-semibold text-slate-700">
                Country *
              </label>
              <input
                id="venue-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="venue-postal" className="block text-xs font-semibold text-slate-700">
                Postal Code
              </label>
              <input
                id="venue-postal"
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="venue-facilities" className="block text-xs font-semibold text-slate-700">
              Facilities (comma-separated)
            </label>
            <input
              id="venue-facilities"
              type="text"
              value={facilitiesInput}
              onChange={(e) => setFacilitiesInput(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {editingVenue ? "Save Changes" : "Create Venue"}
            </button>
          </div>
        </form>
      )}

      {venuesQuery.isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading venues...
        </div>
      ) : venues.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <Building2 className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No venues yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Add a venue to build versioned seating layouts for your reserved-seating events.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {venues.map((venue) => (
            <div
              key={venue.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{venue.name}</h3>
                  <button
                    type="button"
                    onClick={() => openEdit(venue)}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title="Edit venue"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    {venue.address}, {venue.city}, {venue.state}, {venue.country}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                  <Users className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Capacity: {venue.capacity}</span>
                </div>
                {venue.facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {venue.facilities.map((fac) => (
                      <span
                        key={fac}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-3">
                <Link
                  to={`/organizer/venues/${venue.id}/layouts`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Grid3x3 className="h-3.5 w-3.5" />
                  Manage Seating Layouts
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </OrganizerLayout>
  );
}
