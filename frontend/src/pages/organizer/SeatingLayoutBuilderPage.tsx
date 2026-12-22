import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, CopyPlus, Link2, Plus, Trash2 } from "lucide-react";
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
import type { CustomRowInput, LayoutMode, SeatingLayout } from "../../types/venue";

export function SeatingLayoutBuilderPage() {
  const { venueId } = useParams<{ venueId: string }>();
  const queryClient = useQueryClient();

  const [selectedLayoutId, setSelectedLayoutId] = useState<string | null>(null);
  const [newLayoutName, setNewLayoutName] = useState("Main Hall Layout");
  const [newLayoutMode, setNewLayoutMode] = useState<LayoutMode>("STANDARD_GRID");
  const [stageLabel, setStageLabel] = useState("STAGE");

  // Standard grid inputs
  const [gridSectionName, setGridSectionName] = useState("Main Floor");
  const [rowCount, setRowCount] = useState("5");
  const [columnsPerRow, setColumnsPerRow] = useState("10");
  const [blockedLabels, setBlockedLabels] = useState("");

  // Custom rows inputs
  const [customSectionName, setCustomSectionName] = useState("Main Auditorium");
  const [customBlockedLabels, setCustomBlockedLabels] = useState("");
  const [customRows, setCustomRows] = useState<CustomRowInput[]>([
    { rowLabel: "A", seatCount: 12, seatCategory: "VIP" },
    { rowLabel: "B", seatCount: 15, seatCategory: "STANDARD" },
    { rowLabel: "C", seatCount: 10, seatCategory: "STANDARD" }
  ]);

  const [attachEventId, setAttachEventId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const venueQuery = useQuery({
    queryKey: ["organizer-venue", venueId],
    queryFn: () => getOrganizerVenue(venueId!),
    enabled: Boolean(venueId)
  });

  const layoutsQuery = useQuery({
    queryKey: ["venue-layouts", venueId],
    queryFn: () => listVenueLayouts(venueId!),
    enabled: Boolean(venueId)
  });

  const eventsQuery = useQuery({
    queryKey: ["organizer-events"],
    queryFn: listOrganizerEvents
  });

  const layouts = layoutsQuery.data ?? [];
  const activeLayout: SeatingLayout | undefined =
    layouts.find((l) => l.id === selectedLayoutId) ?? layouts[0];

  const reservedEvents = (eventsQuery.data ?? []).filter(
    (e) => e.seatingMode === "RESERVED_SEATING" || e.seatingMode === "HYBRID"
  );

  const invalidateLayouts = () => {
    queryClient.invalidateQueries({ queryKey: ["venue-layouts", venueId] });
  };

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
      setNotice(`Created layout "${created.name}" (v${created.versionNumber}).`);
      invalidateLayouts();
    },
    onError: (err: unknown) => {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Unable to create layout."
      );
    }
  });

  const generateGridMutation = useMutation({
    mutationFn: () => {
      const rows = Number(rowCount);
      const cols = Number(columnsPerRow);
      const blockedList = blockedLabels
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const validSeatLabels = new Set<string>();
      for (let r = 0; r < rows; r++) {
        let n = r;
        let rowLabel = "";
        do {
          rowLabel = String.fromCharCode(65 + (n % 26)) + rowLabel;
          n = Math.floor(n / 26) - 1;
        } while (n >= 0);
        for (let c = 1; c <= cols; c++) {
          validSeatLabels.add(`${rowLabel}${c}`);
        }
      }

      const invalidLabels = blockedList.filter((label) => !validSeatLabels.has(label));
      if (invalidLabels.length > 0) {
        throw new Error(`Invalid blocked seat label(s): ${invalidLabels.join(", ")}`);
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
      setNotice("Standard grid seats generated.");
      invalidateLayouts();
    },
    onError: (err: unknown) => {
      setNotice(null);
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : null) ||
          "Unable to generate grid."
      );
    }
  });

  const saveCustomRowsMutation = useMutation({
    mutationFn: () => {
      const blockedList = customBlockedLabels
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      const validSeatLabels = new Set<string>();
      for (const row of customRows) {
        const prefix = row.rowLabel.trim().toUpperCase();
        for (let num = 1; num <= row.seatCount; num++) {
          validSeatLabels.add(`${prefix}${num}`);
        }
      }
      const invalidLabels = blockedList.filter((label) => !validSeatLabels.has(label));
      if (invalidLabels.length > 0) {
        throw new Error(`Invalid blocked seat label(s): ${invalidLabels.join(", ")}`);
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
        sections: [{ name: customSectionName.trim() || "Main Section", rows: rowsWithBlocked }]
      });
    },
    onSuccess: () => {
      setError(null);
      setNotice("Custom row layout saved.");
      invalidateLayouts();
    },
    onError: (err: unknown) => {
      setNotice(null);
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : null) ||
          "Unable to save custom rows."
      );
    }
  });

  const publishMutation = useMutation({
    mutationFn: () => publishLayoutVersion(activeLayout!.id),
    onSuccess: () => {
      setError(null);
      setNotice("Layout version published and locked.");
      invalidateLayouts();
    },
    onError: (err: unknown) => {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Unable to publish layout."
      );
    }
  });

  const newVersionMutation = useMutation({
    mutationFn: () => createNewLayoutVersion(activeLayout!.id),
    onSuccess: (created) => {
      setSelectedLayoutId(created.id);
      setError(null);
      setNotice(`Created editable draft version v${created.versionNumber}.`);
      invalidateLayouts();
    }
  });

  const attachMutation = useMutation({
    mutationFn: () => attachLayoutToEvent(attachEventId, activeLayout!.id),
    onSuccess: () => {
      setError(null);
      setNotice("Published seating layout attached to event and seat inventory initialized.");
    },
    onError: (err: unknown) => {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Unable to attach layout to event."
      );
    }
  });

  return (
    <OrganizerLayout
      title={venueQuery.data ? `${venueQuery.data.name} — Seating Layouts` : "Seating Layouts"}
      subtitle={
        venueQuery.data
          ? `Capacity: ${venueQuery.data.capacity} seats • ${venueQuery.data.city}, ${venueQuery.data.country}`
          : undefined
      }
    >
      <div className="mb-4">
        <Link
          to="/organizer/venues"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Venues
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Create New Layout</h2>
            <input
              type="text"
              value={newLayoutName}
              onChange={(e) => setNewLayoutName(e.target.value)}
              placeholder="Layout Name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={newLayoutMode}
              onChange={(e) => setNewLayoutMode(e.target.value as LayoutMode)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="STANDARD_GRID">Standard Row × Column Grid</option>
              <option value="CUSTOM_ROWS">Custom Per-Row Seat Counts</option>
            </select>
            <input
              type="text"
              value={stageLabel}
              onChange={(e) => setStageLabel(e.target.value)}
              placeholder="Stage / Screen Label"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => createLayoutMutation.mutate()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Layout
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900">Layout Versions</h2>
            {layouts.length === 0 ? (
              <p className="text-xs text-slate-500">No layouts created for this venue yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {layouts.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedLayoutId(l.id)}
                      className={`w-full rounded-md border px-3 py-2 text-left text-xs ${
                        activeLayout?.id === l.id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>
                          {l.name} (v{l.versionNumber})
                        </span>
                        <span>{l.published ? "PUBLISHED" : "DRAFT"}</span>
                      </div>
                      <div className="mt-0.5 opacity-80">
                        {l.layoutMode} • {l.totalSeats} seats
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          {!activeLayout ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Create or select a layout on the left to configure rows, seats, and preview.
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {activeLayout.name} (v{activeLayout.versionNumber})
                    </h2>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <StatusBadge tone={activeLayout.published ? "success" : "warning"}>
                        {activeLayout.published ? "PUBLISHED" : "DRAFT"}
                      </StatusBadge>
                      <span>{activeLayout.totalSeats} seats generated</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!activeLayout.published ? (
                      <button
                        type="button"
                        onClick={() => publishMutation.mutate()}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Publish Version
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => newVersionMutation.mutate()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                        Create New Version
                      </button>
                    )}
                  </div>
                </div>

                {!activeLayout.published && (
                  <div className="space-y-4">
                    <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                        Standard Grid Generator (Rows × Columns)
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          value={gridSectionName}
                          onChange={(e) => setGridSectionName(e.target.value)}
                          placeholder="Section Name"
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="number"
                          min={1}
                          value={rowCount}
                          onChange={(e) => setRowCount(e.target.value)}
                          placeholder="Rows"
                          aria-label="Number of rows"
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="number"
                          min={1}
                          value={columnsPerRow}
                          onChange={(e) => setColumnsPerRow(e.target.value)}
                          placeholder="Columns per row"
                          aria-label="Seats per row"
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={blockedLabels}
                          onChange={(e) => setBlockedLabels(e.target.value)}
                          placeholder="Blocked seat labels (e.g. C5, C6)"
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => generateGridMutation.mutate()}
                        className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Generate Grid Seats
                      </button>
                    </div>

                    <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Custom Per-Row Builder (Unequal Row Lengths)
                        </h3>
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
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Row
                        </button>
                      </div>
                      <input
                        type="text"
                        value={customSectionName}
                        onChange={(e) => setCustomSectionName(e.target.value)}
                        placeholder="Section Name"
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                      <div className="space-y-2">
                        {customRows.map((row, idx) => (
                          <div key={idx} className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={row.rowLabel}
                              onChange={(e) =>
                                setCustomRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, rowLabel: e.target.value } : r
                                  )
                                )
                              }
                              placeholder="Row"
                              className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <input
                              type="number"
                              min={1}
                              value={row.seatCount}
                              onChange={(e) =>
                                setCustomRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? { ...r, seatCount: Number(e.target.value) || 1 }
                                      : r
                                  )
                                )
                              }
                              placeholder="Seats"
                              className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <select
                              value={row.seatCategory || "STANDARD"}
                              onChange={(e) =>
                                setCustomRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, seatCategory: e.target.value } : r
                                  )
                                )
                              }
                              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            >
                              <option value="STANDARD">STANDARD</option>
                              <option value="VIP">VIP</option>
                              <option value="VVIP">VVIP</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setCustomRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-red-600 hover:text-red-700"
                              aria-label="Remove row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={customBlockedLabels}
                        onChange={(e) => setCustomBlockedLabels(e.target.value)}
                        placeholder="Blocked seat labels (e.g. A1, B5)"
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => saveCustomRowsMutation.mutate()}
                        className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Save Custom Rows
                      </button>
                    </div>
                  </div>
                )}

                {activeLayout.published && (
                  <div className="rounded-md border border-indigo-200 bg-indigo-50 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                      <Link2 className="h-3.5 w-3.5" />
                      Attach Published Layout to Reserved-Seating Event
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={attachEventId}
                        onChange={(e) => setAttachEventId(e.target.value)}
                        className="flex-1 rounded-md border border-indigo-200 bg-white px-3 py-1.5 text-xs"
                      >
                        <option value="">Select a Reserved Seating / Hybrid event...</option>
                        {reservedEvents.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title} ({ev.status})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!attachEventId}
                        onClick={() => attachMutation.mutate()}
                        className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Attach &amp; Initialize Inventory
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <SeatMapPreview layout={activeLayout} />
            </>
          )}
        </div>
      </div>
    </OrganizerLayout>
  );
}
