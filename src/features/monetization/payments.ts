// Payment provider interface. Nothing is connected: there is no SDK, no key and no product.
// A real provider would run on the server (an Edge Function creating a checkout session and a
// webhook writing public.entitlements); the app would only open the checkout URL it gets back.
// See docs/MONETIZACION.md before connecting anything: it costs money and breaks store rules.

export type CheckoutResult = { url: string } | { unavailable: true; reason: string };

export interface PaymentProvider {
  readonly id: 'none' | 'stripe';
  /** Starts buying Premium. Returns a page to open, or why it is not possible. */
  startCheckout(plan: 'premium_monthly' | 'premium_yearly'): Promise<CheckoutResult>;
  /** Opens the page to manage or cancel the subscription. */
  manageSubscription(): Promise<CheckoutResult>;
}

const UNAVAILABLE = { unavailable: true, reason: 'Premium todavía no está a la venta.' } as const;

/** The only provider today: says no, politely. */
export const noPayments: PaymentProvider = {
  id: 'none',
  startCheckout: async () => UNAVAILABLE,
  manageSubscription: async () => UNAVAILABLE,
};

/**
 * What a Stripe adapter must do, for whoever builds it. Not implemented on purpose.
 * - startCheckout: call an Edge Function `create-checkout` (secret key only there) that creates a
 *   Checkout Session for the signed-in person and returns its URL.
 * - manageSubscription: call `create-portal` for a Billing Portal URL.
 * - A `stripe-webhook` function verifies the signature and upserts public.entitlements with
 *   source 'stripe'. The app reads the result with my_plan(); it never trusts the client.
 */
export type StripeAdapterSpec = PaymentProvider & { readonly id: 'stripe' };

export function paymentProvider(): PaymentProvider {
  return noPayments;
}
