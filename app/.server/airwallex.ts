import type {
  AirwallexAuthResponse,
  PaymentIntentCreateRequest,
  PaymentIntentCreateResponse,
  PaymentIntentRetrieveResponse,
} from '~/lib/types/airwallex';

let cachedToken: { token: string; expiresAt: Date } | null = null;

/**
 * Authenticate with Airwallex API and return bearer token
 * Caches token until expiry for efficiency
 */
export async function authenticateAirwallex(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > new Date()) {
    return cachedToken.token;
  }

  const apiKey = process.env.AIRWALLEX_API_KEY;
  const clientId = process.env.AIRWALLEX_CLIENT_ID;
  const baseUrl = process.env.AIRWALLEX_BASE_URL;

  if (!apiKey || !clientId || !baseUrl) {
    throw new Error('Missing Airwallex configuration. Check environment variables.');
  }

  const response = await fetch(`${baseUrl}/api/v1/authentication/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': clientId,
      'x-api-key': apiKey,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Airwallex authentication failed: ${error}`);
  }

  const data: AirwallexAuthResponse = await response.json();

  cachedToken = {
    token: data.token,
    expiresAt: new Date(Date.now() + 55 * 60 * 1000),
  };

  return data.token;
}

/**
 * Create a payment intent with Airwallex
 */
export async function createPaymentIntent(
  amount: number,
  currency: string,
  merchantOrderId: string
): Promise<{ intent_id: string; client_secret: string }> {
  const token = await authenticateAirwallex();
  const baseUrl = process.env.AIRWALLEX_BASE_URL;

  if (!baseUrl) {
    throw new Error('Missing AIRWALLEX_BASE_URL environment variable');
  }

  const requestBody: PaymentIntentCreateRequest = {
    amount,
    currency,
    merchant_order_id: merchantOrderId,
    request_id: `req_${Date.now()}_${Math.random().toString(36).substring(7)}`,
  };

  const response = await fetch(`${baseUrl}/api/v1/pa/payment_intents/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create payment intent: ${error}`);
  }

  const data: PaymentIntentCreateResponse = await response.json();

  return {
    intent_id: data.id,
    client_secret: data.client_secret,
  };
}

/**
 * Retrieve payment intent status from Airwallex
 * Used for server-side verification after payment
 */
export async function getPaymentIntent(
  intentId: string
): Promise<PaymentIntentRetrieveResponse> {
  const token = await authenticateAirwallex();
  const baseUrl = process.env.AIRWALLEX_BASE_URL;

  if (!baseUrl) {
    throw new Error('Missing AIRWALLEX_BASE_URL environment variable');
  }

  const response = await fetch(
    `${baseUrl}/api/v1/pa/payment_intents/${intentId}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to retrieve payment intent: ${error}`);
  }

  const data: PaymentIntentRetrieveResponse = await response.json();
  return data;
}
