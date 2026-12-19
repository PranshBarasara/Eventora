import { apiClient } from "./apiClient";
import type {
  CreateEmployeePayload,
  DocumentCategory,
  OrganizerDocument,
  OrganizerEmployee,
  OrganizerProfile,
  OrganizerProfilePayload,
  StaffStatus,
  UpdateEmployeePayload
} from "../types/organizer";

export async function fetchOrganizerProfile(): Promise<OrganizerProfile> {
  const res = await apiClient.get<OrganizerProfile>("/api/v1/organizer/profile");
  return res.data;
}

export async function createOrganizerProfile(
  payload: OrganizerProfilePayload
): Promise<OrganizerProfile> {
  const res = await apiClient.post<OrganizerProfile>("/api/v1/organizer/profile", payload);
  return res.data;
}

export async function updateOrganizerProfile(
  payload: OrganizerProfilePayload
): Promise<OrganizerProfile> {
  const res = await apiClient.put<OrganizerProfile>("/api/v1/organizer/profile", payload);
  return res.data;
}

export async function uploadOrganizerLogo(file: File): Promise<OrganizerProfile> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post<OrganizerProfile>("/api/v1/organizer/profile/logo", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
}

export async function fetchOrganizerLogoBlobUrl(): Promise<string> {
  const res = await apiClient.get<Blob>("/api/v1/organizer/profile/logo", {
    responseType: "blob"
  });
  return URL.createObjectURL(res.data);
}

export async function fetchOrganizerDocuments(): Promise<OrganizerDocument[]> {
  const res = await apiClient.get<OrganizerDocument[]>("/api/v1/organizer/documents");
  return res.data;
}

export async function uploadOrganizerDocument(
  category: DocumentCategory,
  file: File
): Promise<OrganizerDocument> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post<OrganizerDocument>(
    `/api/v1/organizer/documents?category=${encodeURIComponent(category)}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data;
}

export async function downloadOrganizerDocument(documentId: string, filename: string): Promise<void> {
  const res = await apiClient.get<Blob>(`/api/v1/organizer/documents/${documentId}/download`, {
    responseType: "blob"
  });
  const url = URL.createObjectURL(res.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function fetchOrganizerEmployees(): Promise<OrganizerEmployee[]> {
  const res = await apiClient.get<OrganizerEmployee[]>("/api/v1/organizer/employees");
  return res.data;
}

export async function createOrganizerEmployee(
  payload: CreateEmployeePayload
): Promise<OrganizerEmployee> {
  const res = await apiClient.post<OrganizerEmployee>("/api/v1/organizer/employees", payload);
  return res.data;
}

export async function updateOrganizerEmployee(
  staffId: string,
  payload: UpdateEmployeePayload
): Promise<OrganizerEmployee> {
  const res = await apiClient.put<OrganizerEmployee>(
    `/api/v1/organizer/employees/${staffId}`,
    payload
  );
  return res.data;
}

export async function updateOrganizerEmployeeStatus(
  staffId: string,
  status: StaffStatus
): Promise<OrganizerEmployee> {
  const res = await apiClient.patch<OrganizerEmployee>(
    `/api/v1/organizer/employees/${staffId}/status`,
    { status }
  );
  return res.data;
}

export async function resendEmployeeInvite(staffId: string): Promise<OrganizerEmployee> {
  const res = await apiClient.post<OrganizerEmployee>(
    `/api/v1/organizer/employees/${staffId}/invite`
  );
  return res.data;
}
