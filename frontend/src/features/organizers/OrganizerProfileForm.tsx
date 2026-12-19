import { useState, type FormEvent } from "react";
import type { OrganizationType, OrganizerProfilePayload } from "../../types/organizer";

const ORGANIZATION_TYPES: { value: OrganizationType; label: string }[] = [
  { value: "INDIVIDUAL", label: "Individual / Independent Organizer" },
  { value: "REGISTERED_COMPANY", label: "Registered Company" },
  { value: "NON_PROFIT", label: "Non-Profit Organization" },
  { value: "EDUCATIONAL_INSTITUTION", label: "Educational Institution" },
  { value: "GOVERNMENT", label: "Government Body" },
  { value: "OTHER", label: "Other" }
];

export function OrganizerProfileForm({
  initialValues,
  submitLabel,
  isSubmitting,
  disabled = false,
  onSubmit
}: {
  initialValues?: Partial<OrganizerProfilePayload>;
  submitLabel: string;
  isSubmitting: boolean;
  disabled?: boolean;
  onSubmit: (payload: OrganizerProfilePayload) => Promise<void>;
}) {
  const [form, setForm] = useState<OrganizerProfilePayload>({
    organizationName: initialValues?.organizationName ?? "",
    organizationType: initialValues?.organizationType ?? "REGISTERED_COMPANY",
    contactPerson: initialValues?.contactPerson ?? "",
    email: initialValues?.email ?? "",
    phone: initialValues?.phone ?? "",
    address: initialValues?.address ?? "",
    city: initialValues?.city ?? "",
    state: initialValues?.state ?? "",
    country: initialValues?.country ?? "",
    postalCode: initialValues?.postalCode ?? "",
    website: initialValues?.website ?? "",
    description: initialValues?.description ?? ""
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  const updateField = <K extends keyof OrganizerProfilePayload>(
    key: K,
    value: OrganizerProfilePayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.organizationName.trim() || !form.contactPerson.trim() || !form.email.trim()) {
      setValidationError("Organization name, contact person, and email are required.");
      return;
    }
    setValidationError(null);
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {validationError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {validationError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="organizationName">
            Organization Name *
          </label>
          <input
            id="organizationName"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.organizationName}
            onChange={(e) => updateField("organizationName", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="organizationType">
            Organization Type *
          </label>
          <select
            id="organizationType"
            disabled={disabled || isSubmitting}
            value={form.organizationType}
            onChange={(e) => updateField("organizationType", e.target.value as OrganizationType)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          >
            {ORGANIZATION_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="contactPerson">
            Contact Person *
          </label>
          <input
            id="contactPerson"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.contactPerson}
            onChange={(e) => updateField("contactPerson", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="email">
            Business Email *
          </label>
          <input
            id="email"
            type="email"
            required
            disabled={disabled || isSubmitting}
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="phone">
            Phone Number *
          </label>
          <input
            id="phone"
            type="tel"
            required
            disabled={disabled || isSubmitting}
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="website">
            Website
          </label>
          <input
            id="website"
            type="url"
            disabled={disabled || isSubmitting}
            value={form.website ?? ""}
            onChange={(e) => updateField("website", e.target.value)}
            placeholder="https://example.com"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700" htmlFor="address">
          Street Address *
        </label>
        <input
          id="address"
          type="text"
          required
          disabled={disabled || isSubmitting}
          value={form.address}
          onChange={(e) => updateField("address", e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="city">
            City *
          </label>
          <input
            id="city"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.city}
            onChange={(e) => updateField("city", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="state">
            State / Province *
          </label>
          <input
            id="state"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.state}
            onChange={(e) => updateField("state", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="country">
            Country *
          </label>
          <input
            id="country"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.country}
            onChange={(e) => updateField("country", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700" htmlFor="postalCode">
            Postal Code *
          </label>
          <input
            id="postalCode"
            type="text"
            required
            disabled={disabled || isSubmitting}
            value={form.postalCode}
            onChange={(e) => updateField("postalCode", e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700" htmlFor="description">
          Organization Description
        </label>
        <textarea
          id="description"
          rows={3}
          disabled={disabled || isSubmitting}
          value={form.description ?? ""}
          onChange={(e) => updateField("description", e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
        />
      </div>

      {!disabled && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
}
