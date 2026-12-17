export interface GuestTenantRequest {
  documentNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber: string;
  dateOfBirth?: string;
}

export interface GuestCheckInCodeRequest {
  accessId?: string;
  departmentToken?: string;
  word: string;
}

export interface GuestCheckInValidationResponse {
  expiresAt: string | null;
}

export interface GuestCheckInSubmissionRequest extends GuestCheckInCodeRequest {
  tenants: GuestTenantRequest[];
}

export interface GuestCheckInSubmissionResponse {
  id: number;
  tenantCount: number;
  submittedAt: string;
}