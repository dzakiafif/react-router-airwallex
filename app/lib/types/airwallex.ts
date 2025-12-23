// Airwallex TypeScript Type Definitions

export type AirwallexEnvironment = 'demo' | 'prod';

export type PaymentStatus =
  | 'REQUIRES_PAYMENT_METHOD'
  | 'REQUIRES_CUSTOMER_ACTION'
  | 'SUCCEEDED'
  | 'CANCELLED'
  | 'FAILED';

export interface PaymentIntentCreateRequest {
  amount: number;
  currency: string;
  merchant_order_id: string;
  request_id?: string;
}

export interface PaymentIntentCreateResponse {
  id: string;
  request_id: string;
  amount: number;
  currency: string;
  merchant_order_id: string;
  status: PaymentStatus;
  client_secret: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentIntentRetrieveResponse {
  id: string;
  request_id: string;
  amount: number;
  currency: string;
  merchant_order_id: string;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
  latest_payment_attempt?: {
    id: string;
    amount: number;
    status: string;
    payment_method?: {
      type: string;
      card?: {
        brand: string;
        last4: string;
      };
    };
  };
}

export interface AirwallexAuthResponse {
  token: string;
  expires_at: string;
}

export interface AirwallexCheckoutConfig {
  intent_id: string;
  client_secret: string;
  currency: string;
  country_code?: string;
  successUrl: string;
  methods?: string[];
  locale?: string;
}

export interface AirwallexSDK {
  init: (config: { env: AirwallexEnvironment; origin?: string }) => void;
  payments: {
    redirectToCheckout: (config: AirwallexCheckoutConfig) => Promise<void>;
  };
}

export interface LoaderData {
  paymentStatus: PaymentStatus | null;
  message: string | null;
}

export interface ActionData {
  intent_id: string;
  client_secret: string;
}
