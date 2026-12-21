import type { ReactNode } from "react";

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  info: "bg-indigo-50 text-indigo-700 border-indigo-200"
};

export function StatusBadge({
  tone = "neutral",
  children
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function statusToTone(status: string): BadgeTone {
  switch (status) {
    case "ACTIVE":
    case "APPROVED":
    case "PUBLISHED":
    case "COMPLETED":
      return "success";
    case "PENDING":
    case "PENDING_REVIEW":
    case "CHANGES_REQUESTED":
      return "warning";
    case "REJECTED":
    case "SUSPENDED":
    case "REVOKED":
    case "CANCELLED":
      return "danger";
    case "DRAFT":
    default:
      return "neutral";
  }
}
