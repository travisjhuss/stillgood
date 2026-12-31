"use client";

import {
  CheckoutElementsProvider,
  PaymentElement,
  useCheckoutElements,
} from "@stripe/react-stripe-js/checkout";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import { useState, type ReactNode } from "react";
import { Message } from "@/components/ui/message";

/** As tall as Stripe's fields: stacked on a phone, in rows on wider screens. */
const RESERVED_SPACE = "min-h-115 sm:min-h-57";

type StripeCheckoutProps = { publishableKey: string; clientSecret: string; children: ReactNode };

/**
 * Connects everything inside it to one Stripe session. The card fields are Stripe's own page
 * in a frame, so card details go straight to Stripe and this app never sees them.
 */
export function StripeCheckout({ publishableKey, clientSecret, children }: StripeCheckoutProps) {
  // Kept from the first render, because Stripe does not allow a change afterward.
  const [stripe] = useState(() =>
    // Stripe adds a floating button for developers in test mode. This site is always in test
    // mode, so visitors would see it over the page, and it fails an accessibility check.
    loadStripe(publishableKey, { developerTools: { assistant: { enabled: false } } }),
  );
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
  if (state.type === "loading") {
    return (
      <p role="status" className={RESERVED_SPACE}>
        Loading the card fields.
      </p>
    );
  }
  return (
    // Stripe's frame only grows to its full height once it scrolls into view. Without this space
    // kept free, that would push the Pay button away just as someone on a phone taps it.
    <div className={RESERVED_SPACE}>
      <PaymentElement
        options={{ wallets: { applePay: "never", googlePay: "never", link: "never" } }}
        onLoadError={() => setHasFailed(true)}
      />
    </div>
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
