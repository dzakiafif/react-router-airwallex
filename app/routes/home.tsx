import { useState } from 'react';
import { useFetcher, useLoaderData, useNavigate } from 'react-router';
import type { Route } from './+types/home';
import { createPaymentIntent, getPaymentIntent } from '~/.server/airwallex';
import { redirectToCheckout } from '~/lib/airwallex-client';
import { Toast } from '~/components/ui/toast';
import type { ActionData, LoaderData } from '~/lib/types/airwallex';

export function meta({}: Route.MetaArgs) {
  return [
    { title: 'Airwallex Payment' },
    { name: 'description', content: 'Secure payment powered by Airwallex' },
  ];
}

export async function loader({ request }: Route.LoaderArgs): Promise<LoaderData> {
  const url = new URL(request.url);
  const intentId = url.searchParams.get('intent_id');

  if (intentId) {
    try {
      const paymentIntent = await getPaymentIntent(intentId);
      return {
        paymentStatus: paymentIntent.status,
        message:
          paymentIntent.status === 'SUCCEEDED'
            ? 'Payment successful! Thank you for your payment.'
            : 'Payment failed. Please try again.',
      };
    } catch (error) {
      console.error('Error verifying payment:', error);
      return {
        paymentStatus: 'FAILED',
        message: 'Error verifying payment. Please contact support.',
      };
    }
  }

  return { paymentStatus: null, message: null };
}

export async function action({ request }: Route.ActionArgs): Promise<ActionData> {
  const formData = await request.formData();
  const amount = formData.get('amount');

  if (!amount) {
    throw new Error('Amount is required');
  }

  try {
    const { intent_id, client_secret } = await createPaymentIntent(
      Number(amount),
      'USD',
      `order_${Date.now()}`
    );

    return { intent_id, client_secret };
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new Error('Failed to create payment intent. Please try again.');
  }
}

export default function Home() {
  const { paymentStatus, message } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const showToast = paymentStatus !== null && message !== null;

  function handleCloseToast() {
    navigate('/', { replace: true });
  }

  async function handleContinueToPayment() {
    if (!fetcher.data) {
      return;
    }

    setIsRedirecting(true);

    try {
      await redirectToCheckout(fetcher.data.intent_id, fetcher.data.client_secret, {
        currency: 'USD',
        countryCode: 'US',
        successUrl: `${window.location.origin}/?status=success&intent_id=${fetcher.data.intent_id}`,
      });
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : 'Failed to redirect to payment page'}`);
      setIsRedirecting(false);
    }
  }

  const isProcessing = fetcher.state === 'submitting';
  const showContinueButton = fetcher.data && !isRedirecting;

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Secure Payment
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Powered by Airwallex
            </p>
          </div>

          <fetcher.Form method="post" className="space-y-6">
            <div>
              <label
                htmlFor="amount"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Payment Amount (USD)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 dark:text-gray-400">
                  $
                </span>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  min="1"
                  step="0.01"
                  defaultValue="100.00"
                  required
                  disabled={isProcessing}
                  className="block w-full pl-8 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:hover:shadow-md"
            >
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Processing...
                </span>
              ) : (
                'Pay Now'
              )}
            </button>
          </fetcher.Form>

          {showContinueButton && (
            <button
              onClick={handleContinueToPayment}
              disabled={isRedirecting}
              className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRedirecting ? 'Redirecting...' : 'Continue to Payment →'}
            </button>
          )}

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <span>Secure payment processing</span>
            </div>
          </div>
        </div>

        <div className="mt-4 text-center text-xs text-gray-600 dark:text-gray-400">
          <p>Test Mode - Use Airwallex test cards</p>
        </div>
      </div>

      {showToast && message && (
        <Toast
          variant={paymentStatus === 'SUCCEEDED' ? 'success' : 'error'}
          message={message}
          onClose={handleCloseToast}
        />
      )}
    </main>
  );
}
