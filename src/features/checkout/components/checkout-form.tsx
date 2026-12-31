"use client";

import { useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ErrorSummary } from "@/components/ui/error-summary";
import { TextField } from "@/components/ui/field";
import { findFieldError, listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { Message } from "@/components/ui/message";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextLink } from "@/components/ui/text-link";
import { formatExactPrice } from "@/features/listings/price";
import { UsAddressFields } from "@/features/shipping/components/us-address-fields";
import { EMPTY_BUYER_FORM, buyerDetailsSchema, type BuyerFormValues } from "../buyer-details";
import { preparePaymentAction } from "../checkout-actions";
import { checkoutCompletePath } from "../checkout-paths";
import type { PaymentForm } from "../payment-session";
import { HoldTimer } from "./hold-timer";
import { StripeCardFields, StripeCheckout } from "./stripe-card-fields";

const CONNECTION_PROBLEM: Problem = {
  title: "That did not go through.",
  text: "Check your connection and try again. You will never pay twice for one item.",
};

/** Stripe marks the field itself, but that is easy to miss far above the Pay button. */
const CARD_NOT_READY: Problem = {
  title: "Check your card details.",
  text: "The payment section below shows what is missing or wrong.",
};

type Problem = { title: string; text: string };
type PaymentResult = { sessionId: string } | { problem: Problem };

/** What the form needs from Stripe. Null where Stripe is not set up. */
type CardPayment = {
  /** Marks mistakes in the card fields and says whether there are none. */
  check: () => Promise<boolean>;
  pay: (email: string) => Promise<PaymentResult>;
} | null;

type CheckoutFormProps = {
  listingId: string;
  /** The item's photo, name and store. */
  summary: ReactNode;
  itemPriceCents: number;
  shippingCents: number;
  hold: { secondsLeft: number; isExtended: boolean };
  /** What the buyer typed before, so a reload does not clear it. */
  values: BuyerFormValues;
  payment: Exclude<PaymentForm, { state: "complete" }>;
  /** Where to sign in and come back from. Left out for someone who is signed in. */
  signInPath?: string;
};

/** The checkout: contact, address and card on one page, with the hold and the total beside it. */
export function CheckoutForm(props: CheckoutFormProps) {
  const { payment } = props;
  if (payment.state !== "ready") {
    return (
      <CheckoutFields
        {...props}
        payment={null}
        cardFields={
          <Message
            variant="error"
            title={
              payment.state === "not-set-up"
                ? "Payments are not set up on this computer."
                : "We cannot reach Stripe right now."
            }
          >
            <p>
              {payment.state === "not-set-up"
                ? "Add Stripe test keys to .env.local to pay."
                : "Reload the page in a moment. The item stays held for you."}
            </p>
          </Message>
        }
      />
    );
  }
  return (
    <StripeCheckout {...payment}>
      <StripeCheckoutFields {...props} />
    </StripeCheckout>
  );
}

/** Lets the form take the payment through the Stripe session around it. */
function StripeCheckoutFields(props: CheckoutFormProps) {
  const state = useCheckoutElements();
  const checkout = state.type === "success" ? state.checkout : null;

  const payment: CardPayment = checkout && {
    check: async () => (await checkout.validateElements()).type === "success",
    pay: async (email) => {
      const result = await checkout.confirm({ email, redirect: "if_required" });
      if (result.type === "success") return { sessionId: result.session.id };
      return {
        problem: {
          title:
            result.error.code === "paymentFailed"
              ? "Your card was declined."
              : "The payment did not go through.",
          text: "You have not been charged. Try again or use another card. The item is still held for you.",
        },
      };
    },
  };

  return (
    <CheckoutFields
      {...props}
      payment={payment}
      // Stripe's own total, so the button always shows what the card will be charged.
      payAmount={checkout?.total.total.amount}
      cardFields={<StripeCardFields />}
    />
  );
}

type CheckoutFieldsProps = Omit<CheckoutFormProps, "payment"> & {
  payment: CardPayment;
  payAmount?: string;
  cardFields: ReactNode;
};

function CheckoutFields({
  listingId,
  summary,
  itemPriceCents,
  shippingCents,
  hold,
  values,
  payment,
  payAmount,
  cardFields,
  signInPath,
}: CheckoutFieldsProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [problem, setProblem] = useState<Problem>();
  const [isPaying, setIsPaying] = useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  // A ref, because the timer can run out while a payment is on its way.
  const progress = useRef({ isPaying: false, hasEnded: false });
  const total = formatExactPrice(itemPriceCents + shippingCents);

  /** The server decides what to show now: the ended hold, or the order if a payment made it. */
  const showResult = () => router.refresh();

  function showProblem(nextProblem?: Problem, nextErrors: FieldError[] = []) {
    setProblem(nextProblem);
    setErrors(nextErrors);
    // The message is above the form and the button below it, so take the buyer there.
    requestAnimationFrame(() => feedback.current?.focus());
  }

  /** Returns the paid session's id, or null if something has to be fixed or shown first. */
  async function takePayment(typed: BuyerFormValues): Promise<string | null> {
    const details = buyerDetailsSchema.safeParse(typed);
    const isCardReady = payment ? await payment.check() : true;
    if (!details.success) {
      showProblem(undefined, listFieldErrors(details.error));
      return null;
    }
    if (!isCardReady) {
      showProblem(CARD_NOT_READY);
      return null;
    }

    const prepared = await preparePaymentAction(listingId, typed);
    if (prepared.outcome === "invalid") {
      showProblem(undefined, prepared.errors);
      return null;
    }
    if (prepared.outcome === "refused") {
      // The path may be this very page, so also ask for a fresh copy.
      router.replace(prepared.path);
      showResult();
      return null;
    }
    if (!payment) {
      showProblem({ title: "You cannot pay yet.", text: "The card fields have not loaded." });
      return null;
    }

    const result = await payment.pay(details.data.email);
    if ("sessionId" in result) return result.sessionId;
    showProblem(result.problem);
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (progress.current.isPaying) return;
    const typed = readForm(new FormData(event.currentTarget));
    progress.current.isPaying = true;
    setIsPaying(true);

    const sessionId = await takePayment(typed).catch(() => {
      showProblem(CONNECTION_PROBLEM);
      return null;
    });
    // The button stays busy while the next page opens.
    if (sessionId) return router.push(checkoutCompletePath(sessionId));

    progress.current.isPaying = false;
    setIsPaying(false);
    if (progress.current.hasEnded) showResult();
  }

  function endHold() {
    progress.current.hasEnded = true;
    // A payment that is on its way decides the outcome. Do not take the page away from it.
    if (!progress.current.isPaying) showResult();
  }

  return (
    <form
      noValidate
      // Only matters before the scripts load: "post" keeps the address out of the web address.
      method="post"
      onSubmit={submit}
      className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-18"
    >
      <div className="lg:col-start-2">
        <HoldTimer listingId={listingId} {...hold} onEnd={endHold} />
      </div>
      <div className="lg:col-start-2">{summary}</div>

      <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-span-3 lg:row-start-1">
        <div ref={feedback} tabIndex={-1} className="scroll-mt-6 empty:hidden">
          {errors.length > 0 && <ErrorSummary errors={errors} />}
          {problem && (
            <Message variant="error" title={problem.title}>
              <p>{problem.text}</p>
            </Message>
          )}
        </div>
        <p className="text-small text-muted">Every field is required unless marked optional.</p>
        <section className="flex flex-col gap-4.5">
          <SectionHeading numeral="I">Contact</SectionHeading>
          <TextField
            id="email"
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            defaultValue={values.email}
            hint="No account needed. Your private order link shows right after you pay."
            error={findFieldError(errors, "email")}
          />
          {signInPath && <TextLink href={signInPath}>Have an account? Sign in</TextLink>}
        </section>
        <section className="flex flex-col gap-4.5">
          <SectionHeading numeral="II">Ship to</SectionHeading>
          <TextField
            id="fullName"
            name="fullName"
            label="Full name"
            autoComplete="name"
            required
            defaultValue={values.fullName}
            error={findFieldError(errors, "fullName")}
          />
          <UsAddressFields
            streetLabel="Street address"
            unitLabel="Apartment, optional"
            values={values}
            errors={errors}
          />
        </section>
        <section className="flex flex-col gap-4.5">
          <SectionHeading numeral="III">Payment</SectionHeading>
          <TestCardNote />
          {cardFields}
        </section>
      </div>

      <section className="flex flex-col gap-5.5 lg:col-start-2">
        <SectionHeading numeral="IV">Total</SectionHeading>
        <dl className="flex flex-col gap-3">
          <PriceRow label="Item" amount={formatExactPrice(itemPriceCents)} />
          <PriceRow label="Shipping" amount={formatExactPrice(shippingCents)} />
          <div className="flex justify-between gap-4 border-t-2 border-ink pt-3 text-price">
            <dt>Total</dt>
            <dd>{total}</dd>
          </div>
        </dl>
        {/* aria-disabled and not disabled, because a disabled button loses keyboard focus. */}
        <Button type="submit" aria-disabled={isPaying}>
          {isPaying ? "Paying" : `Pay ${payAmount ?? total}`}
        </Button>
        <p className="text-small text-muted">
          The seller is paid after delivery. No returns for fit or change of mind. If it is not as
          described or never arrives, it can be refunded after review.
        </p>
      </section>
    </form>
  );
}

/** Tells visitors how to pay, because a real card does not work here. */
function TestCardNote() {
  return (
    <div className="border-l-4 border-teal pl-4 text-small">
      <p className="font-medium">This is a demo. No real money moves, so do not use a real card.</p>
      <p>
        Test card <span className="whitespace-nowrap select-all">4242 4242 4242 4242</span>, with any
        future date, any 3-digit code and any ZIP code.
      </p>
    </div>
  );
}

function PriceRow({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd>{amount}</dd>
    </div>
  );
}

/** Reads the buyer's fields. Card details are never in the form, only in Stripe's frame. */
function readForm(form: FormData): BuyerFormValues {
  const readField = (name: keyof BuyerFormValues) => {
    const value = form.get(name);
    return typeof value === "string" ? value : EMPTY_BUYER_FORM[name];
  };
  return {
    email: readField("email"),
    fullName: readField("fullName"),
    street: readField("street"),
    unit: readField("unit"),
    city: readField("city"),
    state: readField("state"),
    zip: readField("zip"),
  };
}
