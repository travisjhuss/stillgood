import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorSummary } from "@/components/ui/error-summary";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Message } from "@/components/ui/message";

/** Shows both button styles, as a button and as a link. */
export function ButtonSamples() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <Button>Preview</Button>
      <Button variant="outline">Save draft</Button>
      <ButtonLink href="/" variant="outline">
        Back to shop
      </ButtonLink>
    </div>
  );
}

/** Shows a notice and an error. */
export function MessageSamples() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Message variant="notice" title="We have your message.">
        <p>We reply by email.</p>
      </Message>
      <Message variant="error" title="That email and password do not match.">
        <p>Try again, or reset your password.</p>
      </Message>
    </div>
  );
}

/** Shows the field types that the checkout sample does not use. */
export function FieldSamples() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <SelectField id="sample-era" label="Era" defaultValue="1970s">
        <option>1970s</option>
        <option>1980s</option>
        <option>Unsure</option>
      </SelectField>
      <TextField id="sample-brand" label="Brand" />
      <TextAreaField
        id="sample-description"
        label="Description"
        rows={2}
        defaultValue="Tan suede, snap front, long back fringe."
      />
      <CheckboxField label="Brand unknown" defaultChecked />
    </div>
  );
}

const EMAIL_ERROR_ID = "error-email";
const ZIP_ERROR_ID = "error-zip";

/** Shows a form with mistakes, as drawn in the CheckoutErrors wireframe. */
export function FormErrorSample() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <ErrorSummary
        errors={[
          { fieldId: EMAIL_ERROR_ID, message: "Check your email" },
          { fieldId: ZIP_ERROR_ID, message: "Enter a 5 digit ZIP code" },
        ]}
      />
      <TextField
        id={EMAIL_ERROR_ID}
        label="Email"
        type="email"
        defaultValue="you.example.com"
        error="That email is missing something, such as @."
      />
      <TextField
        id={ZIP_ERROR_ID}
        label="ZIP code"
        inputMode="numeric"
        defaultValue="606"
        error="Enter a 5 digit ZIP code."
      />
    </div>
  );
}
