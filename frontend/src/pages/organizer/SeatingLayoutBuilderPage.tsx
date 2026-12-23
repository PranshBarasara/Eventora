
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  CopyPlus,
  Link2,
  Plus,
  Trash2,
  LayoutGrid,
  Armchair,
  Eye,
  Settings,
  Info
} from "lucide-react";

import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import { SeatMapPreview } from "../../components/SeatMapPreview";
import { StatusBadge } from "../../components/StatusBadge";
import { listOrganizerEvents } from "../../services/eventService";

import {
  attachLayoutToEvent,
  createNewLayoutVersion,
  createVenueLayout,
  generateGridLayout,
  getOrganizerVenue,
  listVenueLayouts,
  publishLayoutVersion,
  saveCustomRowsLayout
} from "../../services/venueService";

import type {
  CustomRowInput,
  LayoutMode,
  SeatingLayout
} from "../../types/venue";

export function SeatingLayoutBuilderPage() {
  const { venueId } = useParams<{ venueId: string }>();
  const queryClient = useQueryClient();

  // Selected layout
  const [selectedLayoutId, setSelectedLayoutId] =
    useState<string | null>(null);

  // New layout details
  const [newLayoutName, setNewLayoutName] =
    useState("Main Hall Layout");

  const [newLayoutMode, setNewLayoutMode] =
    useState<LayoutMode>("STANDARD_GRID");

  const [stageLabel, setStageLabel] = useState("STAGE");

  // Standard grid inputs
  const [gridSectionName, setGridSectionName] =
    useState("Main Floor");

  const [rowCount, setRowCount] = useState("5");
  const [columnsPerRow, setColumnsPerRow] = useState("10");
  const [blockedLabels, setBlockedLabels] = useState("");

  // Custom row inputs
  const [customSectionName, setCustomSectionName] =
    useState("Main Auditorium");

  const [customBlockedLabels, setCustomBlockedLabels] =
    useState("");

  const [customRows, setCustomRows] = useState<CustomRowInput[]>([
    { rowLabel: "A", seatCount: 12, seatCategory: "VIP" },
    { rowLabel: "B", seatCount: 15, seatCategory: "STANDARD" },
    { rowLabel: "C", seatCount: 10, seatCategory: "STANDARD" }
  ]);

  // Event attachment
  const [attachEventId, setAttachEventId] = useState("");

  // Messages
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Fetch venue
  const venueQuery = useQuery({
    queryKey: ["organizer-venue", venueId],
    queryFn: () => getOrganizerVenue(venueId!),
    enabled: Boolean(venueId)
  });

  // Fetch layouts
  const layoutsQuery = useQuery({
    queryKey: ["venue-layouts", venueId],
    queryFn: () => listVenueLayouts(venueId!),
    enabled: Boolean(venueId)
  });

  // Fetch organizer events
  const eventsQuery = useQuery({
    queryKey: ["organizer-events"],
    queryFn: listOrganizerEvents
  });

  const layouts = layoutsQuery.data ?? [];

  const activeLayout: SeatingLayout | undefined =
    layouts.find((l) => l.id === selectedLayoutId) ?? layouts[0];

  const reservedEvents = (eventsQuery.data ?? []).filter(
    (e) =>
      e.seatingMode === "RESERVED_SEATING" ||
      e.seatingMode === "HYBRID"
  );

  const invalidateLayouts = () => {
    queryClient.invalidateQueries({
      queryKey: ["venue-layouts", venueId]
    });
  };

  // --------------------------------
  // CREATE LAYOUT
  // --------------------------------

  const createLayoutMutation = useMutation({
    mutationFn: () =>
      createVenueLayout(venueId!, {
        name: newLayoutName.trim(),
        layoutMode: newLayoutMode,
        stageLabel: stageLabel.trim() || "STAGE"
      }),

    onSuccess: (created) => {
      setSelectedLayoutId(created.id);
      setError(null);

      setNotice(
        `Created layout "${created.name}" (v${created.versionNumber}).`
      );

      invalidateLayouts();
    },

    onError: (err: unknown) => {
      setError(
        (err as {
          response?: { data?: { message?: string } };
        })?.response?.data?.message || "Unable to create layout."
      );
    }
  });

  // --------------------------------
  // GENERATE STANDARD GRID
  // --------------------------------

  const generateGridMutation = useMutation({
    mutationFn: () => {
      const rows = Number(rowCount);
      const cols = Number(columnsPerRow);

      if (!Number.isInteger(rows) || rows < 1 ||
          !Number.isInteger(cols) || cols < 1) {
        throw new Error("Enter valid row and column numbers.");
      }

      const blockedList = blockedLabels
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const validSeatLabels = new Set<string>();

      for (let r = 0; r < rows; r++) {
        let n = r;
        let rowLabel = "";

        do {
          rowLabel =
            String.fromCharCode(65 + (n % 26)) + rowLabel;

          n = Math.floor(n / 26) - 1;
        } while (n >= 0);

        for (let c = 1; c <= cols; c++) {
          validSeatLabels.add(`${rowLabel}${c}`);
        }
      }

      const invalidLabels = blockedList.filter(
        (label) => !validSeatLabels.has(label)
      );

      if (invalidLabels.length > 0) {
        throw new Error(
          `Invalid blocked seat label(s): ${invalidLabels.join(", ")}`
        );
      }

      return generateGridLayout(activeLayout!.id, {
        sectionName: gridSectionName.trim() || "Main Floor",
        rowCount: rows,
        columnsPerRow: cols,
        seatCategory: "STANDARD",
        blockedSeatLabels: blockedList
      });
    },

    onSuccess: () => {
      setError(null);
      setNotice("Standard grid seats generated successfully.");
      invalidateLayouts();
    },

    onError: (err: unknown) => {
      setNotice(null);

      setError(
        (err as {
          response?: { data?: { message?: string } };
        })?.response?.data?.message ||
          (err instanceof Error ? err.message : null) ||
          "Unable to generate grid."
      );
    }
  });

  // --------------------------------
  // SAVE CUSTOM ROWS
  // --------------------------------

  const saveCustomRowsMutation = useMutation({
    mutationFn: () => {
      if (customRows.length === 0) {
        throw new Error("Please add at least one row.");
      }

      const blockedList = customBlockedLabels
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const validSeatLabels = new Set<string>();

      for (const row of customRows) {
        const prefix = row.rowLabel.trim().toUpperCase();

        if (!prefix || row.seatCount < 1) {
          throw new Error("Enter valid row labels and seat counts.");
        }

        for (let num = 1; num <= row.seatCount; num++) {
          validSeatLabels.add(`${prefix}${num}`);
        }
      }

      const invalidLabels = blockedList.filter(
        (label) => !validSeatLabels.has(label)
      );

      if (invalidLabels.length > 0) {
        throw new Error(
          `Invalid blocked seat label(s): ${invalidLabels.join(", ")}`
        );
      }

      const blockedSet = new Set(blockedList);

      const rowsWithBlocked = customRows.map((row) => {
        const prefix = row.rowLabel.trim().toUpperCase();

        const blockedSeatNumbers: number[] = [];

        for (let num = 1; num <= row.seatCount; num++) {
          if (blockedSet.has(`${prefix}${num}`)) {
            blockedSeatNumbers.push(num);
          }
        }

        return {
          ...row,
          blockedSeatNumbers
        };
      });

      return saveCustomRowsLayout(activeLayout!.id, {
        stageLabel: stageLabel.trim() || "STAGE",
        sections: [
          {
            name: customSectionName.trim() || "Main Section",
            rows: rowsWithBlocked
          }
        ]
      });
    },

    onSuccess: () => {
      setError(null);
      setNotice("Custom row layout saved successfully.");
      invalidateLayouts();
    },

    onError: (err: unknown) => {
      setNotice(null);

      setError(
        (err as {
          response?: { data?: { message?: string } };
        })?.response?.data?.message ||
          (err instanceof Error ? err.message : null) ||
          "Unable to save custom rows."
      );
    }
  });

  // --------------------------------
  // PUBLISH LAYOUT
  // --------------------------------

  const publishMutation = useMutation({
    mutationFn: () => publishLayoutVersion(activeLayout!.id),

    onSuccess: () => {
      setError(null);
      setNotice("Layout published successfully and locked.");
      invalidateLayouts();
    },

    onError: (err: unknown) => {
      setError(
        (err as {
          response?: { data?: { message?: string } };
        })?.response?.data?.message ||
          "Unable to publish layout."
      );
    }
  });

  // --------------------------------
  // CREATE NEW VERSION
  // --------------------------------

  const newVersionMutation = useMutation({
    mutationFn: () => createNewLayoutVersion(activeLayout!.id),

    onSuccess: (created) => {
      setSelectedLayoutId(created.id);
      setError(null);

      setNotice(
        `Created editable draft version v${created.versionNumber}.`
      );

      invalidateLayouts();
    },

    onError: () => {
      setError("Unable to create a new layout version.");
    }
  });

  // --------------------------------
  // ATTACH LAYOUT TO EVENT
  // --------------------------------

  const attachMutation = useMutation({
    mutationFn: () =>
      attachLayoutToEvent(attachEventId, activeLayout!.id),

    onSuccess: () => {
      setError(null);

      setNotice(
        "Seating layout attached to event and seat inventory initialized."
      );
    },

    onError: (err: unknown) => {
      setError(
        (err as {
          response?: { data?: { message?: string } };
        })?.response?.data?.message ||
          "Unable to attach layout to event."
      );
    }
  });

  const isCreating =
    createLayoutMutation.isPending;

  const isGenerating =
    generateGridMutation.isPending;

  const isSaving =
    saveCustomRowsMutation.isPending;

  return (
    <OrganizerLayout
      title={
        venueQuery.data
          ? `${venueQuery.data.name} — Seating Layouts`
          : "Seating Layouts"
      }
      subtitle={
        venueQuery.data
          ? `Capacity: ${venueQuery.data.capacity} seats • ${venueQuery.data.city}, ${venueQuery.data.country}`
          : "Create and manage seating arrangements for your venue."
      }
    >
      <div className="space-y-6">

        {/* BACK BUTTON */}

        <Link
          to="/organizer/venues"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Venues
        </Link>

        {/* INTRODUCTION */}

        <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-4">
          <h2 className="text-base font-bold text-indigo-950">
            Manage Your Venue Seating
          </h2>

          <p className="mt-1 text-sm text-indigo-800">
            Follow these simple steps to create your seating plan,
            organize seats and make it available for event bookings.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { number: "1", label: "Create Layout" },
              { number: "2", label: "Generate Seats" },
              { number: "3", label: "Preview Seats" },
              { number: "4", label: "Publish Layout" }
            ].map((step) => (
              <div
                key={step.number}
                className="flex items-center gap-2 rounded-md bg-white p-3"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {step.number}
                </span>

                <span className="text-xs font-semibold text-slate-800">
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* SUCCESS MESSAGE */}

        {notice && (
          <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            {notice}
          </div>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* MAIN GRID */}

        <div className="grid gap-6 lg:grid-cols-3">

          {/* LEFT SIDE */}

          <div className="space-y-5">

            {/* STEP 1 */}

            <section className="rounded-lg border border-slate-200 bg-white p-5">

              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                  <Plus className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Step 1: Create New Layout
                  </h2>

                  <p className="text-xs text-slate-500">
                    Enter your seating plan details.
                  </p>
                </div>
              </div>

              <div className="space-y-3">

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Layout Name
                  </label>

                  <input
                    type="text"
                    value={newLayoutName}
                    onChange={(e) => setNewLayoutName(e.target.value)}
                    placeholder="Example: Main Hall Layout"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Seating Layout Type
                  </label>

                  <select
                    value={newLayoutMode}
                    onChange={(e) =>
                      setNewLayoutMode(e.target.value as LayoutMode)
                    }
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="STANDARD_GRID">
                      Standard Row × Column Grid
                    </option>

                    <option value="CUSTOM_ROWS">
                      Custom Rows
                    </option>
                  </select>

                  <p className="mt-1 text-xs text-slate-500">
                    Standard Grid: Equal seats in every row.
                    Custom Rows: Different seat counts per row.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Stage / Screen Name
                  </label>

                  <input
                    type="text"
                    value={stageLabel}
                    onChange={(e) => setStageLabel(e.target.value)}
                    placeholder="STAGE"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="button"
                  disabled={!newLayoutName.trim() || isCreating}
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    createLayoutMutation.mutate();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {isCreating ? "Creating..." : "Create Layout"}
                </button>
              </div>
            </section>

            {/* EXISTING LAYOUT VERSIONS */}

            <section className="rounded-lg border border-slate-200 bg-white p-5">

              <div className="mb-3 flex items-center gap-2">
                <CopyPlus className="h-4 w-4 text-indigo-600" />

                <h2 className="text-sm font-bold text-slate-900">
                  Your Layout Versions
                </h2>
              </div>

              <p className="mb-3 text-xs text-slate-500">
                Select a layout to view or manage it.
              </p>

              {layoutsQuery.isLoading ? (
                <p className="text-xs text-slate-500">
                  Loading layouts...
                </p>
              ) : layouts.length === 0 ? (
                <div className="rounded-md bg-slate-50 p-4 text-center">
                  <LayoutGrid className="mx-auto h-7 w-7 text-slate-300" />

                  <p className="mt-2 text-xs text-slate-500">
                    No layouts created yet.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {layouts.map((layout) => (
                    <li key={layout.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLayoutId(layout.id);
                          setError(null);
                          setNotice(null);
                        }}
                        className={`w-full rounded-md border p-3 text-left transition-colors ${
                          activeLayout?.id === layout.id
                            ? "border-indigo-600 bg-indigo-50"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {layout.name} (v{layout.versionNumber})
                          </span>

                          <StatusBadge
                            tone={layout.published ? "success" : "warning"}
                          >
                            {layout.published ? "PUBLISHED" : "DRAFT"}
                          </StatusBadge>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {layout.layoutMode} • {layout.totalSeats} seats
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* RIGHT SIDE */}

          <div className="space-y-5 lg:col-span-2">

            {!activeLayout ? (
              <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
                <LayoutGrid className="mx-auto h-10 w-10 text-slate-300" />

                <h2 className="mt-3 text-base font-bold text-slate-900">
                  Start Creating Your Seating Layout
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Create a new layout using the form on the left.
                  You can then generate seats and preview your arrangement.
                </p>
              </div>
            ) : (
              <>

                {/* SELECTED LAYOUT INFORMATION */}

                <section className="rounded-lg border border-slate-200 bg-white p-5">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {activeLayout.name} (v{activeLayout.versionNumber})
                      </h2>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusBadge
                          tone={activeLayout.published ? "success" : "warning"}
                        >
                          {activeLayout.published ? "PUBLISHED" : "DRAFT"}
                        </StatusBadge>

                        <span className="text-xs text-slate-500">
                          {activeLayout.totalSeats} seats generated
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">

                      {!activeLayout.published ? (
                        <button
                          type="button"
                          disabled={
                            publishMutation.isPending ||
                            activeLayout.totalSeats === 0
                          }
                          onClick={() => {
                            setError(null);
                            publishMutation.mutate();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />

                          {publishMutation.isPending
                            ? "Publishing..."
                            : "Publish Layout"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={newVersionMutation.isPending}
                          onClick={() => newVersionMutation.mutate()}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <CopyPlus className="h-4 w-4" />

                          {newVersionMutation.isPending
                            ? "Creating..."
                            : "Create New Version"}
                        </button>
                      )}
                    </div>
                  </div>

                  {!activeLayout.published && (
                    <div className="mt-4 flex items-start gap-2 rounded-md bg-blue-50 p-3 text-xs text-blue-800">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />

                      <p>
                        This is a draft layout. You can generate seats,
                        customize rows and preview the arrangement before
                        publishing it.
                      </p>
                    </div>
                  )}
                </section>

                {/* STEP 2: SEAT GENERATION */}

                {!activeLayout.published && (
                  <section className="rounded-lg border border-slate-200 bg-white p-5">

                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                        <Settings className="h-5 w-5" />
                      </div>

                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Step 2: Configure Your Seats
                        </h2>

                        <p className="text-xs text-slate-500">
                          Select your layout type and enter seat details.
                        </p>
                      </div>
                    </div>

                    {/* STANDARD GRID */}

                    {activeLayout.layoutMode === "STANDARD_GRID" && (
                      <div className="space-y-4">

                        <div className="rounded-md border border-slate-200 p-4">

                          <h3 className="text-sm font-semibold text-slate-900">
                            Standard Seating Grid
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            Create equal-length rows and columns.
                          </p>

                          <div className="mt-4 grid gap-3 sm:grid-cols-3">

                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-700">
                                Section Name
                              </label>

                              <input
                                type="text"
                                value={gridSectionName}
                                onChange={(e) =>
                                  setGridSectionName(e.target.value)
                                }
                                placeholder="Main Floor"
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-700">
                                Number of Rows
                              </label>

                              <input
                                type="number"
                                min={1}
                                value={rowCount}
                                onChange={(e) =>
                                  setRowCount(e.target.value)
                                }
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-700">
                                Seats Per Row
                              </label>

                              <input
                                type="number"
                                min={1}
                                value={columnsPerRow}
                                onChange={(e) =>
                                  setColumnsPerRow(e.target.value)
                                }
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                              />
                            </div>
                          </div>

                          <div className="mt-3">
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Blocked Seats (Optional)
                            </label>

                            <input
                              type="text"
                              value={blockedLabels}
                              onChange={(e) =>
                                setBlockedLabels(e.target.value)
                              }
                              placeholder="Example: C5, C6, D2"
                              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                            />

                            <p className="mt-1 text-xs text-slate-500">
                              Separate seat labels using commas.
                            </p>
                          </div>

                          <div className="mt-4 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
                            Total seats before blocking:{" "}
                            <strong>
                              {(Number(rowCount) || 0) *
                                (Number(columnsPerRow) || 0)}
                            </strong>
                          </div>

                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => {
                              setError(null);
                              setNotice(null);
                              generateGridMutation.mutate();
                            }}
                            className="mt-4 inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <LayoutGrid className="h-4 w-4" />

                            {isGenerating
                              ? "Generating..."
                              : "Generate Seats"}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* CUSTOM ROWS */}

                    {activeLayout.layoutMode === "CUSTOM_ROWS" && (
                      <div className="space-y-4">

                        <div className="rounded-md border border-slate-200 p-4">

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">
                                Custom Seating Rows
                              </h3>

                              <p className="mt-1 text-xs text-slate-500">
                                Create rows with different numbers of seats.
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setCustomRows((prev) => [
                                  ...prev,
                                  {
                                    rowLabel: `R${prev.length + 1}`,
                                    seatCount: 10,
                                    seatCategory: "STANDARD"
                                  }
                                ])
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Plus className="h-4 w-4" />
                              Add Row
                            </button>
                          </div>

                          <div className="mt-4">
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Section Name
                            </label>

                            <input
                              type="text"
                              value={customSectionName}
                              onChange={(e) =>
                                setCustomSectionName(e.target.value)
                              }
                              placeholder="Main Auditorium"
                              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                            />
                          </div>

                          <div className="mt-4 space-y-3">

                            {customRows.map((row, idx) => (
                              <div
                                key={idx}
                                className="rounded-md border border-slate-200 bg-slate-50 p-3"
                              >
                                <div className="mb-2 flex items-center justify-between">
                                  <span className="text-xs font-semibold text-slate-700">
                                    Row {idx + 1}
                                  </span>

                                  <button
                                    type="button"
                                    disabled={customRows.length <= 1}
                                    onClick={() =>
                                      setCustomRows((prev) =>
                                        prev.filter((_, i) => i !== idx)
                                      )
                                    }
                                    className="text-red-600 hover:text-red-700 disabled:opacity-30"
                                    aria-label="Remove row"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>

                                <div className="grid gap-2 sm:grid-cols-3">

                                  <div>
                                    <label className="mb-1 block text-xs text-slate-600">
                                      Row Label
                                    </label>

                                    <input
                                      type="text"
                                      value={row.rowLabel}
                                      onChange={(e) =>
                                        setCustomRows((prev) =>
                                          prev.map((r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  rowLabel: e.target.value
                                                }
                                              : r
                                          )
                                        )
                                      }
                                      placeholder="A"
                                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-sm"
                                    />
                                  </div>

                                  <div>
                                    <label className="mb-1 block text-xs text-slate-600">
                                      Number of Seats
                                    </label>

                                    <input
                                      type="number"
                                      min={1}
                                      value={row.seatCount}
                                      onChange={(e) =>
                                        setCustomRows((prev) =>
                                          prev.map((r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  seatCount:
                                                    Number(e.target.value) || 1
                                                }
                                              : r
                                          )
                                        )
                                      }
                                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-sm"
                                    />
                                  </div>

                                  <div>
                                    <label className="mb-1 block text-xs text-slate-600">
                                      Seat Category
                                    </label>

                                    <select
                                      value={row.seatCategory || "STANDARD"}
                                      onChange={(e) =>
                                        setCustomRows((prev) =>
                                          prev.map((r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  seatCategory: e.target.value
                                                }
                                              : r
                                          )
                                        )
                                      }
                                      className="w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-sm"
                                    >
                                      <option value="STANDARD">
                                        Standard
                                      </option>

                                      <option value="VIP">
                                        VIP
                                      </option>

                                      <option value="VVIP">
                                        VVIP
                                      </option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="mt-4">
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Blocked Seats (Optional)
                            </label>

                            <input
                              type="text"
                              value={customBlockedLabels}
                              onChange={(e) =>
                                setCustomBlockedLabels(e.target.value)
                              }
                              placeholder="Example: A1, B5, C3"
                              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                            />

                            <p className="mt-1 text-xs text-slate-500">
                              Enter seat labels separated by commas.
                            </p>
                          </div>

                          <div className="mt-3 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
                            Total seats:{" "}
                            <strong>
                              {customRows.reduce(
                                (sum, row) => sum + row.seatCount,
                                0
                              )}
                            </strong>
                          </div>

                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => {
                              setError(null);
                              setNotice(null);
                              saveCustomRowsMutation.mutate();
                            }}
                            className="mt-4 inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />

                            {isSaving
                              ? "Saving..."
                              : "Save Custom Seating"}
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* STEP 4: PUBLISH / ATTACH EVENT */}

                {activeLayout.published && (
                  <section className="rounded-lg border border-emerald-200 bg-white p-5">

                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>

                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Layout Successfully Published
                        </h2>

                        <p className="text-xs text-slate-500">
                          Your seating arrangement is ready to be connected
                          to an event.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-md bg-slate-50 p-4">

                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Link2 className="h-4 w-4 text-indigo-600" />
                        Attach Layout to an Event
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Choose an event that supports reserved seating
                        or hybrid seating.
                      </p>

                      <div className="mt-4 flex flex-col gap-3 sm:flex-row">

                        <select
                          value={attachEventId}
                          onChange={(e) =>
                            setAttachEventId(e.target.value)
                          }
                          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="">
                            Select an Event
                          </option>

                          {reservedEvents.map((event) => (
                            <option key={event.id} value={event.id}>
                              {event.title} ({event.status})
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={
                            !attachEventId || attachMutation.isPending
                          }
                          onClick={() => {
                            setError(null);
                            attachMutation.mutate();
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Link2 className="h-4 w-4" />

                          {attachMutation.isPending
                            ? "Attaching..."
                            : "Attach to Event"}
                        </button>
                      </div>

                      {reservedEvents.length === 0 && (
                        <p className="mt-3 text-xs text-amber-700">
                          No reserved-seating or hybrid events are
                          currently available.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* STEP 3: PREVIEW */}

                <section className="space-y-3">

                  <div className="flex items-center gap-2">
                    <Eye className="h-5 w-5 text-indigo-600" />

                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Step 3: Preview Seating Arrangement
                      </h2>

                      <p className="text-xs text-slate-500">
                        Review the seats and their arrangement.
                      </p>
                    </div>
                  </div>

                  <SeatMapPreview layout={activeLayout} />

                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </OrganizerLayout>
  );
}
