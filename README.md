# Intelligent Data API — Node.js SDK

TypeScript/Node.js client for the [Intelligent Data API](https://portal.smartvmapi.com) by apexanalytix. Validate addresses, tax IDs, and bank accounts; look up business registrations; screen for sanctions and disqualified directors.

## Installation

```bash
npm install @intelligentdata/sdk
```

## Quick Start

```typescript
import { IntelligentDataClient } from '@intelligentdata/sdk';

const client = new IntelligentDataClient({ apiKey: 'svm...' });

const result = await client.validateAddress({
  addressLine1: '123 Main St',
  city: 'New York',
  state: 'NY',
  postalCode: '10001',
  country: 'US',
});

console.log(`Valid: ${result.isValid}, Score: ${result.confidenceScore}`);
```

## Authentication

### API Key (recommended)

```typescript
const client = new IntelligentDataClient({ apiKey: 'svm...' });
```

### OAuth2 Client Credentials

```typescript
const client = new IntelligentDataClient({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
});
```

## Methods

| Method | Description | Endpoint |
|--------|-------------|----------|
| `validateAddress()` | Validate and standardize a postal address | POST /api/validate/address |
| `validateTaxId()` | Validate a tax identification number | POST /api/validate/taxid |
| `validateBankAccount()` | Verify bank account details | POST /api/validate/bank |
| `lookupBusiness()` | Look up official business registration data | POST /api/enrich/business |
| `checkSanctions()` | Screen against global sanctions lists | POST /api/risk/sanctions |
| `checkDirectors()` | Check for disqualified directors | POST /api/risk/directors |

## Error Handling

```typescript
import { IntelligentDataClient, ApiError, RateLimitError } from '@intelligentdata/sdk';

const client = new IntelligentDataClient({ apiKey: 'svm...' });

try {
  const result = await client.validateAddress(req);
} catch (err) {
  if (err instanceof RateLimitError) {
    console.log(`Rate limited, retry after ${err.retryAfter}s`);
  } else if (err instanceof ApiError) {
    console.log(`API error [${err.status}]: ${err.message}`);
  }
}
```

All response objects include a `raw` property with the full API response for fields not yet mapped to typed properties.

## Configuration

```typescript
const client = new IntelligentDataClient({
  apiKey: 'svm...',
  baseUrl: 'https://api.smartvmapi.com', // default
  timeout: 30000,                         // milliseconds
});
```

## Requirements

- Node.js 18+ (uses built-in `fetch`)
- Zero runtime dependencies

## License

MIT
