import { SelectField, TextField } from "@/components/ui/field";
import { findFieldError, type FieldError } from "@/components/ui/field-errors";
import { US_STATES } from "../us-states";

type UsAddressFieldsProps = {
  streetLabel: string;
  unitLabel: string;
  /** What to fill in at first. */
  values: { street: string; unit: string; city: string; state: string; zip: string };
  errors: FieldError[];
};

/** The fields of a US address: street, unit, city, state and ZIP code. */
export function UsAddressFields({ streetLabel, unitLabel, values, errors }: UsAddressFieldsProps) {
  return (
    <>
      <TextField
        id="street"
        name="street"
        label={streetLabel}
        autoComplete="address-line1"
        required
        defaultValue={values.street}
        error={findFieldError(errors, "street")}
      />
      <TextField
        id="unit"
        name="unit"
        label={unitLabel}
        autoComplete="address-line2"
        defaultValue={values.unit}
        error={findFieldError(errors, "unit")}
      />
      <TextField
        id="city"
        name="city"
        label="City"
        autoComplete="address-level2"
        required
        defaultValue={values.city}
        error={findFieldError(errors, "city")}
      />
      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        <SelectField
          // React clears a select after a form is sent. A new key makes it show the choice again.
          key={values.state}
          id="state"
          name="state"
          label="State"
          autoComplete="address-level1"
          required
          defaultValue={values.state}
          error={findFieldError(errors, "state")}
        >
          <option value="">Choose</option>
          {Object.entries(US_STATES).map(([code, stateName]) => (
            <option key={code} value={code}>
              {stateName}
            </option>
          ))}
        </SelectField>
        <TextField
          id="zip"
          name="zip"
          label="ZIP code"
          inputMode="numeric"
          autoComplete="postal-code"
          required
          defaultValue={values.zip}
          error={findFieldError(errors, "zip")}
        />
      </div>
    </>
  );
}
