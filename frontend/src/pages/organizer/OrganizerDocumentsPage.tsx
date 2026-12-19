import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Download, FileText, Upload } from "lucide-react";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import {
  downloadOrganizerDocument,
  fetchOrganizerDocuments,
  fetchOrganizerProfile,
  uploadOrganizerDocument
} from "../../services/organizerService";
import type { DocumentCategory } from "../../types/organizer";

const DOCUMENT_CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: "BUSINESS_REGISTRATION", label: "Business Registration" },
  { value: "AUTHORIZED_REPRESENTATIVE_PROOF", label: "Authorized Representative Proof" },
  { value: "TAX_CERTIFICATE", label: "Tax Certificate" },
  { value: "OTHER", label: "Other Supporting Document" }
];

export function OrganizerDocumentsPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<DocumentCategory>("BUSINESS_REGISTRATION");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const profileQuery = useQuery({
    queryKey: ["organizer-profile"],
    queryFn: fetchOrganizerProfile,
    retry: false
  });

  const documentsQuery = useQuery({
    queryKey: ["organizer-documents"],
    queryFn: fetchOrganizerDocuments,
    enabled: Boolean(profileQuery.data)
  });

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!selectedFile) {
        throw new Error("Please select a file.");
      }
      return uploadOrganizerDocument(category, selectedFile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-documents"] });
      setSelectedFile(null);
      setFeedback({ type: "success", text: "Document uploaded and queued for review." });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to upload document.";
      setFeedback({ type: "error", text: msg });
    }
  });

  const handleUpload = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: "error", text: "Choose a PDF, PNG, or JPEG file first." });
      return;
    }
    setFeedback(null);
    uploadMutation.mutate();
  };

  const isSuspended = profileQuery.data?.status === "SUSPENDED";

  return (
    <OrganizerLayout
      title="Verification Documents"
      subtitle="Upload legal and identity documents for platform verification. Files are stored privately."
    >
      <div className="space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Upload New Document</h2>
          <p className="mt-1 text-xs text-slate-500">
            Accepted formats: PDF, PNG, JPEG (max 5 MB).
          </p>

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

          <form onSubmit={handleUpload} className="mt-4 grid gap-4 sm:grid-cols-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700" htmlFor="docCategory">
                Document Category
              </label>
              <select
                id="docCategory"
                value={category}
                disabled={isSuspended || uploadMutation.isPending}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                {DOCUMENT_CATEGORIES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700" htmlFor="docFile">
                Select File
              </label>
              <input
                id="docFile"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                disabled={isSuspended || uploadMutation.isPending}
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100"
              />
            </div>

            <div className="flex justify-end sm:justify-start">
              <button
                type="submit"
                disabled={isSuspended || uploadMutation.isPending || !profileQuery.data}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Submitted Documents</h2>
          </div>

          {documentsQuery.isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading documents...</div>
          ) : !documentsQuery.data || documentsQuery.data.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No verification documents uploaded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">Document</th>
                    <th className="px-6 py-3 font-medium">Category</th>
                    <th className="px-6 py-3 font-medium">Size</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {documentsQuery.data.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-slate-400" />
                          <span>{doc.originalFilename}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">{doc.category}</td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {(doc.fileSize / 1024).toFixed(1)} KB
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge tone={statusToTone(doc.status)}>{doc.status}</StatusBadge>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => downloadOrganizerDocument(doc.id, doc.originalFilename)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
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
