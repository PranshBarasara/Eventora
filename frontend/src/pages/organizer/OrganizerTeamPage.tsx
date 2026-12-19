import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Mail, UserPlus } from "lucide-react";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import {
  createOrganizerEmployee,
  fetchOrganizerEmployees,
  resendEmployeeInvite,
  updateOrganizerEmployeeStatus
} from "../../services/organizerService";
import type { StaffPermission, StaffStatus } from "../../types/organizer";

const STAFF_PERMISSIONS: { value: StaffPermission; label: string }[] = [
  { value: "SCAN_TICKETS", label: "Scan & validate tickets" },
  { value: "VIEW_CHECKIN_RECORDS", label: "View check-in records" },
  { value: "VIEW_ATTENDEES", label: "View attendee list" }
];

export function OrganizerTeamPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<StaffPermission[]>(["SCAN_TICKETS"]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const employeesQuery = useQuery({
    queryKey: ["organizer-employees"],
    queryFn: fetchOrganizerEmployees
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createOrganizerEmployee({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        permissions
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-employees"] });
      setEmail("");
      setFullName("");
      setPassword("");
      setPermissions(["SCAN_TICKETS"]);
      setFeedback({ type: "success", text: "Employee account created in Keycloak and added to your team." });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to create employee account.";
      setFeedback({ type: "error", text: msg });
    }
  });

  const statusMutation = useMutation({
    mutationFn: ({ staffId, status }: { staffId: string; status: StaffStatus }) =>
      updateOrganizerEmployeeStatus(staffId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-employees"] });
      setFeedback({ type: "success", text: "Employee status updated." });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to update employee status.";
      setFeedback({ type: "error", text: msg });
    }
  });

  const inviteMutation = useMutation({
    mutationFn: (staffId: string) => resendEmployeeInvite(staffId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-employees"] });
      setFeedback({ type: "success", text: "Employee invitation resent." });
    }
  });

  const togglePermission = (perm: StaffPermission) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (permissions.length === 0) {
      setFeedback({ type: "error", text: "Select at least one permission." });
      return;
    }
    setFeedback(null);
    createMutation.mutate();
  };

  const activeCount = (employeesQuery.data ?? []).filter((e) => e.status === "ACTIVE").length;

  return (
    <OrganizerLayout
      title="Team & Staff Accounts"
      subtitle={`Manage up to 3 active employee accounts for event check-in operations (${activeCount}/3 active).`}
    >
      <div className="space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Add Employee Account</h2>

          {feedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="empName">
                  Full Name *
                </label>
                <input
                  id="empName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="empEmail">
                  Email *
                </label>
                <input
                  id="empEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700" htmlFor="empPassword">
                  Password *
                </label>
                <input
                  id="empPassword"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">Granular Permissions</div>
              <div className="flex flex-wrap gap-4">
                {STAFF_PERMISSIONS.map((perm) => (
                  <label key={perm.value} className="inline-flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={permissions.includes(perm.value)}
                      onChange={() => togglePermission(perm.value)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    {perm.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={createMutation.isPending || activeCount >= 3}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {createMutation.isPending ? "Adding..." : "Add Employee"}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Employee Roster</h2>
          </div>

          {employeesQuery.isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading employees...</div>
          ) : !employeesQuery.data || employeesQuery.data.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No employee accounts created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">Employee</th>
                    <th className="px-6 py-3 font-medium">Permissions</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Invites</th>
                    <th className="px-6 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {employeesQuery.data.map((emp) => (
                    <tr key={emp.staffId} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{emp.fullName}</div>
                        <div className="text-xs text-slate-500">{emp.email}</div>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {emp.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700"
                            >
                              {perm}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge tone={statusToTone(emp.status)}>{emp.status}</StatusBadge>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {emp.invitationCount}
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => inviteMutation.mutate(emp.staffId)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Mail className="h-3 w-3" />
                          Invite
                        </button>
                        {emp.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() =>
                              statusMutation.mutate({ staffId: emp.staffId, status: "INACTIVE" })
                            }
                            className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              statusMutation.mutate({ staffId: emp.staffId, status: "ACTIVE" })
                            }
                            className="rounded-md border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            Activate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </OrganizerLayout>
  );
}
