import { OAuth2TokenManager } from './auth';
import { ApiError, AuthenticationError, RateLimitError } from './errors';
import type {
  AddressRequest,
  AddressResponse,
  BankAccountRequest,
  BankAccountResponse,
  BusinessLookupRequest,
  BusinessLookupResponse,
  DirectorsRequest,
  DirectorsResponse,
  SanctionsRequest,
  SanctionsResponse,
  TaxIdRequest,
  TaxIdResponse,
} from './models';

const VERSION = '0.1.0';
const DEFAULT_BASE_URL = 'https://api.smartvmapi.com';
const MAX_RETRIES = 3;

export interface ClientOptions {
  apiKey?: string;
  clientId?: string;
  clientSecret?: string;
  tokenUrl?: string;
  baseUrl?: string;
  timeout?: number;
}

export class IntelligentDataClient {
  private apiKey: string | undefined;
  private baseUrl: string;
  private timeout: number;
  private oauth: OAuth2TokenManager | null;

  constructor(options: ClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.timeout = options.timeout ?? 30_000;
    this.oauth = null;

    if (options.clientId && options.clientSecret) {
      this.oauth = new OAuth2TokenManager(
        options.clientId,
        options.clientSecret,
        options.tokenUrl ?? `${this.baseUrl}/api/oauth/token`,
      );
    }
  }

  private async headers(): Promise<Record<string, string>> {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': `intelligentdata-node-sdk/${VERSION}`,
    };

    if (this.apiKey) {
      h['X-Api-Key'] = this.apiKey;
    } else if (this.oauth) {
      const token = await this.oauth.getToken();
      h['Authorization'] = `Bearer ${token}`;
    }

    return h;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeout);

      try {
        const resp = await fetch(url, {
          method,
          headers: await this.headers(),
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (resp.status === 429) {
          const retryAfter = parseFloat(resp.headers.get('Retry-After') ?? String(2 ** attempt));
          if (attempt < MAX_RETRIES - 1) {
            await sleep(retryAfter * 1000);
            continue;
          }
          const raw = await safeJson(resp);
          throw new RateLimitError(retryAfter, raw);
        }

        if (resp.status >= 500) {
          lastError = new ApiError(resp.status, await resp.text());
          if (attempt < MAX_RETRIES - 1) {
            await sleep(2 ** attempt * 1000);
            continue;
          }
          throw lastError;
        }

        if (resp.status === 401 || resp.status === 403) {
          const raw = await safeJson(resp);
          throw new AuthenticationError(raw.message as string ?? 'Authentication failed', raw);
        }

        if (resp.status >= 400) {
          const raw = await safeJson(resp);
          throw new ApiError(resp.status, raw.message as string ?? 'Request failed', raw);
        }

        return (await resp.json()) as T;
      } catch (err) {
        clearTimeout(timer);
        if (err instanceof ApiError) throw err;
        lastError = err as Error;
        if (attempt < MAX_RETRIES - 1) {
          await sleep(2 ** attempt * 1000);
          continue;
        }
      }
    }

    throw lastError ?? new ApiError(0, 'Request failed after retries');
  }

  // ── Public Methods ────────────────────────────────────────────────────

  async validateAddress(req: AddressRequest): Promise<AddressResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/validate/address', req);
    return {
      isValid: (data.isValid as boolean) ?? false,
      confidenceScore: (data.confidenceScore as number) ?? 0,
      standardizedAddress: (data.standardizedAddress as Record<string, string>) ?? {},
      raw: data,
    };
  }

  async validateTaxId(req: TaxIdRequest): Promise<TaxIdResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/validate/taxid', req);
    return {
      isValid: (data.isValid as boolean) ?? false,
      taxIdType: (data.taxIdType as string) ?? '',
      country: (data.country as string) ?? '',
      registeredName: (data.registeredName as string) ?? '',
      raw: data,
    };
  }

  async validateBankAccount(req: BankAccountRequest): Promise<BankAccountResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/validate/bank', req);
    return {
      isValid: (data.isValid as boolean) ?? false,
      bankName: (data.bankName as string) ?? '',
      accountType: (data.accountType as string) ?? '',
      raw: data,
    };
  }

  async lookupBusiness(req: BusinessLookupRequest): Promise<BusinessLookupResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/enrich/business', req);
    return {
      found: (data.found as boolean) ?? false,
      companyName: (data.companyName as string) ?? '',
      registrationNumber: (data.registrationNumber as string) ?? '',
      status: (data.status as string) ?? '',
      address: (data.address as Record<string, string>) ?? {},
      raw: data,
    };
  }

  async checkSanctions(req: SanctionsRequest): Promise<SanctionsResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/risk/sanctions', req);
    return {
      hasMatches: (data.hasMatches as boolean) ?? false,
      matches: (data.matches as Record<string, unknown>[]) ?? [],
      screenedLists: (data.screenedLists as string[]) ?? [],
      raw: data,
    };
  }

  async checkDirectors(req: DirectorsRequest): Promise<DirectorsResponse> {
    const data = await this.request<Record<string, unknown>>('POST', '/api/risk/directors', req);
    return {
      hasDisqualified: (data.hasDisqualified as boolean) ?? false,
      directors: (data.directors as Record<string, unknown>[]) ?? [],
      raw: data,
    };
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function safeJson(resp: Response): Promise<Record<string, unknown>> {
  try {
    return (await resp.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}
