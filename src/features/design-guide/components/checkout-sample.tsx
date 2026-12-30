import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Message } from "@/components/ui/message";
import { SectionHeading } from "@/components/ui/section-heading";

/**
 * The contact and shipping parts of the checkout wireframes, to check the shared
 * components together. It is a picture of a form: nothing is sent or saved.
 */
export function CheckoutSample() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-18">
      <div className="flex flex-col gap-8">
        <p className="text-small text-muted">Every field is required unless marked optional.</p>
        <section className="flex flex-col gap-4.5">
          <SectionHeading numeral="I" level={3}>
            Contact
          </SectionHeading>
          <TextField
            id="checkout-email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            hint="No account needed. We email your receipt and a private order link."
          />
        </section>
        <section className="flex flex-col gap-4.5">
          <SectionHeading numeral="II" level={3}>
            Ship to
          </SectionHeading>
          <TextField id="checkout-name" label="Full name" autoComplete="name" required />
          <TextField
            id="checkout-street"
            label="Street address"
            autoComplete="address-line1"
            required
          />
          <TextField
            id="checkout-apartment"
            label="Apartment, optional"
            autoComplete="address-line2"
          />
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-[2fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1">
              <TextField id="checkout-city" label="City" autoComplete="address-level2" required />
            </div>
            <TextField id="checkout-state" label="State" autoComplete="address-level1" required />
            <TextField
              id="checkout-zip"
              label="ZIP code"
              inputMode="numeric"
              autoComplete="postal-code"
              required
            />
          </div>
        </section>
      </div>
      <div className="flex flex-col gap-5.5">
        <Message variant="notice" title="Held for you for 10 minutes.">
          <p>9:42 left.</p>
        </Message>
        <Button>Pay $94.50</Button>
        <p className="text-small text-muted">
          This is a sample. The button does nothing and no payment is taken.
        </p>
      </div>
    </div>
  );
}
