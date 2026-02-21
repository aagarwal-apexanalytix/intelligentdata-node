// ── Address Validation ────────────────────────────────────────────────────

export interface AddressRequest {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
}

export interface AddressResponse {
  isValid: boolean;
  confidenceScore: number;
  standardizedAddress: Record<string, string>;
  raw: Record<string, unknown>;
}

// ── Tax ID Validation ─────────────────────────────────────────────────────

export interface TaxIdRequest {
  taxId: string;
  country: string;
  taxIdType?: string;
}

export interface TaxIdResponse {
  isValid: boolean;
  taxIdType: string;
  country: string;
  registeredName: string;
  raw: Record<string, unknown>;
}

// ── Bank Account Validation ───────────────────────────────────────────────

export interface BankAccountRequest {
  accountNumber: string;
  country: string;
  routingNumber?: string;
  iban?: string;
  bankCode?: string;
}

export interface BankAccountResponse {
  isValid: boolean;
  bankName: string;
  accountType: string;
  raw: Record<string, unknown>;
}

// ── Business Lookup ───────────────────────────────────────────────────────

export interface BusinessLookupRequest {
  companyName: string;
  country: string;
  registrationNumber?: string;
  state?: string;
}

export interface BusinessLookupResponse {
  found: boolean;
  companyName: string;
  registrationNumber: string;
  status: string;
  address: Record<string, string>;
  raw: Record<string, unknown>;
}

// ── Sanctions Screening ──────────────────────────────────────────────────

export interface SanctionsRequest {
  entityName: string;
  entityType?: string;
  country?: string;
}

export interface SanctionsResponse {
  hasMatches: boolean;
  matches: Record<string, unknown>[];
  screenedLists: string[];
  raw: Record<string, unknown>;
}

// ── Directors Check ───────────────────────────────────────────────────────

export interface DirectorsRequest {
  companyName: string;
  country: string;
  registrationNumber?: string;
}

export interface DirectorsResponse {
  hasDisqualified: boolean;
  directors: Record<string, unknown>[];
  raw: Record<string, unknown>;
}
