/** OAuth2 token manager for client credentials flow. */

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

export class OAuth2TokenManager {
  private clientId: string;
  private clientSecret: string;
  private tokenUrl: string;
  private cache: TokenCache | null = null;

  constructor(clientId: string, clientSecret: string, tokenUrl: string) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.tokenUrl = tokenUrl;
  }

  async getToken(): Promise<string> {
    if (this.cache && Date.now() < this.cache.expiresAt - 30_000) {
      return this.cache.accessToken;
    }

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });

    const resp = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!resp.ok) {
      throw new Error(`OAuth2 token request failed: ${resp.status}`);
    }

    const data = (await resp.json()) as { access_token: string; expires_in?: number };

    this.cache = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    };

    return this.cache.accessToken;
  }
}
