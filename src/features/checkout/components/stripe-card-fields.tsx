"use client";

import {
  CheckoutElementsProvider,
  PaymentElement,
  useCheckoutElements,
} from "@stripe/react-stripe-js/checkout";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import { useState, type ReactNode } from "react";
import { Message } from "@/components/ui/message";

type StripeCheckoutProps = { publishableKey: string; clientSecret: string; children: ReactNode };

/**
 * Connects everything inside it to one Stripe session. The card fields are Stripe's own page
 * in a frame, so card details go straight to Stripe and this app never sees them.
 */
export function StripeCheckout({ publishableKey, clientSecret, children }: StripeCheckoutProps) {
  // Kept from the first render, because Stripe does not allow a change afterward.
  const [stripe] = useState(() => loadStripe(publishableKey));
  const [options] = useState(() => ({
    clientSecret,
    elementsOptions: { appearance: readAppearance() },
  }));

  return (
    <CheckoutElementsProvider stripe={stripe} options={options}>
      {children}
    </CheckoutElementsProvider>
  );
}

/** Stripe's card number, expiry and security code fields. */
export function StripeCardFields() {
  const state = useCheckoutElements();
  const [hasFailed, setHasFailed] = useState(false);

  if (state.type === "error" || hasFailed) {
    return (
      <Message variant="error" title="The card fields did not load.">
        <p>Check your connection and reload the page. The item stays held for you.</p>
      </Message>
    );
  }
  if (state.type === "loading") return <p role="status">Loading the card fields.</p>;
  return (
    <PaymentElement
      options={{ wallets: { applePay: "never", googlePay: "never", link: "never" } }}
      onLoadError={() => setHasFailed(true)}
    />
  );
}

/** Gives Stripe's fields the marketplace's colors and shapes, read from the theme's tokens. */
function readAppearance(): Appearance {
  if (typeof document === "undefined") return {};
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim();

  return {
    theme: "stripe",
    // Labels stay above the fields and visible, like the rest of the form.
    labels: "above",
    variables: {
      colorPrimary: token("--color-ink"),
      colorBackground: token("--color-paper"),
      colorText: token("--color-ink"),
      colorTextSecondary: token("--color-muted"),
      colorTextPlaceholder: token("--color-muted"),
      colorDanger: token("--color-magenta"),
      borderRadius: "0px",
      // At least 16px, because iOS zooms the page in on smaller fields.
      fontSizeBase: "16px",
    },
    rules: {
      ".Input": { border: `1px solid ${token("--color-field-line")}`, boxShadow: "none" },
      ".Input:focus": {
        border: `1px solid ${token("--color-ink")}`,
        boxShadow: "none",
        outline: `2px solid ${token("--color-ink")}`,
      },
      ".Input--invalid": { border: `2px solid ${token("--color-magenta")}`, boxShadow: "none" },
      ".Label": { color: token("--color-muted") },
    },
  };
}
