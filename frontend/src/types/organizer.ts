export type OrganizationType =
  | "INDIVIDUAL"
  | "REGISTERED_COMPANY"
  | "NON_PROFIT"
  | "EDUCATIONAL_INSTITUTION"
  | "GOVERNMENT"
  | "OTHER";

export type OrganizerStatus = "PENDING" | "ACTIVE" | "REJECTED" | "SUSPENDED";

export type DocumentCategory =
  | "BUSINESS_REGISTRATION"
  | "AUTHORIZED_REPRESENTATIVE_PROOF"
  | "TAX_CERTIFICATE"
  | "OTHER";

export type DocumentStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export type StaffStatus = "ACTIVE" | "INACTIVE" | "REVOKED";

export type StaffPermission =
  | "VIEW_ATTENDEES"
  | "SCAN_TICKETS"
  | "VIEW_CHECKIN_RECORDS";

export interface OrganizerProfile {
  id: string;
  userId: string;
  organizationName: string;
  organizationType: OrganizationType;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  website: string | null;
  description: string | null;
  hasLogo: boolean;
  status: OrganizerStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizerProfilePayload {
  organizationName: string;
  organizationType: OrganizationType;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  website?: string;
  description?: string;
}

export interface OrganizerDocument {
  id: string;
  organizerId: string;
  category: DocumentCategory;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  status: DocumentStatus;
  reviewNotes: string | null;
  createdAt: string;
}

export interface OrganizerEmployee {
  staffId: string;
  employeeUserId: string;
  organizerUserId: string;
  email: string;
  fullName: string;
  status: StaffStatus;
  permissions: string[];
  invitationSentAt: string | null;
  invitationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeePayload {
  oidcSubject?: string;
  email: string;
  fullName: string;
  password?: string;
  permissions: StaffPermission[];
}

export interface UpdateEmployeePayload {
  email: string;
  fullName: string;
  permissions: StaffPermission[];
}
