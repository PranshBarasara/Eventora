import type { EventSeatStatus, SeatingLayout } from "../types/venue";

const statusStyle: Record<EventSeatStatus, string> = {
  AVAILABLE: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  RESERVED: "border-amber-300 bg-amber-100 text-amber-800",
  SOLD: "border-slate-300 bg-slate-200 text-slate-500",
  BLOCKED: "border-red-200 bg-red-50 text-red-400 line-through"
};

export function SeatMapPreview({ layout }: { layout: SeatingLayout }) {
  return (
    <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5">
      <div className="mx-auto max-w-md rounded border border-slate-300 bg-slate-900 py-1.5 text-center text-xs font-bold tracking-widest text-white uppercase">
        {layout.stageLabel || "STAGE"}
      </div>

      <div className="flex flex-wrap justify-center gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-50" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-amber-300 bg-amber-100" />
          Reserved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-300 bg-slate-200" />
          Sold
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-red-200 bg-red-50" />
          Blocked
        </span>
      </div>

      {layout.sections.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">
          No sections or seats generated yet.
        </div>
      ) : (
        <div className="space-y-6 overflow-x-auto">
          {layout.sections.map((section) => (
            <div key={section.id} className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {section.name}
              </div>
              <div className="space-y-1.5">
                {section.rows.map((row) => (
                  <div key={row.id} className="flex items-center gap-2">
                    <span className="w-8 shrink-0 text-right text-xs font-semibold text-slate-700">
                      {row.rowLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {row.seats.map((seat) => (
                        <span
                          key={seat.id}
                          title={`${seat.seatLabel} (${seat.seatCategory}${
                            seat.accessible ? ", Accessible" : ""
                          }) - ${seat.status}`}
                          className={`inline-flex h-7 min-w-8 items-center justify-center rounded border px-1.5 text-[11px] font-medium ${
                            statusStyle[seat.status]
                          } ${seat.aisleAfter ? "mr-3" : ""}`}
                        >
                          {seat.seatLabel}
                          {seat.accessible ? "*" : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
