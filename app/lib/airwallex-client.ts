import { init } from '@airwallex/components-sdk';
import type { AirwallexEnvironment } from './types/airwallex';

/**
 * Redirect to Airwallex hosted checkout page
 */
export async function redirectToCheckout(
  intentId: string,
  clientSecret: string,
  options: {
    currency: string;
    countryCode?: string;
    successUrl: string;
  }
): Promise<void> {
  const env = (import.meta.env.VITE_AIRWALLEX_ENV as AirwallexEnvironment) || 'demo';

  const { payments } = await init({
    env,
    origin: window.location.origin,
    enabledElements: ['payments']
  });

  if (!payments) {
    throw new Error('Failed to initialize Airwallex payments');
  }

  const config = {
    env,
    intent_id: intentId,
    client_secret: clientSecret,
    currency: options.currency,
    successUrl: options.successUrl,
    mode: 'payment' as 'payment' | 'recurring',
    autoCapture: true
  };

  payments.redirectToCheckout(config);
}
