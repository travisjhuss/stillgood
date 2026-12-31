import type { Metadata } from "next";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { CheckoutSample } from "@/features/design-guide/components/checkout-sample";
import { ColorSwatches } from "@/features/design-guide/components/color-swatches";
import {
  ButtonSamples,
  FieldSamples,
  FormErrorSample,
  MessageSamples,
} from "@/features/design-guide/components/component-samples";
import { GuideSection } from "@/features/design-guide/components/guide-section";
import { TypeSamples } from "@/features/design-guide/components/type-samples";

export const metadata: Metadata = {
  title: "Design basics",
  description: "The colors, type and shared components behind Stillgood.",
  robots: { index: false },
};

/** A public reference page for the shared design. Not linked from the marketplace. */
export default function DesignPage() {
  return (
    <PageMain>
      <PageTitle>Design basics</PageTitle>
      <div className="flex flex-col gap-14">
        <GuideSection title="Colors">
          <ColorSwatches />
        </GuideSection>
        <GuideSection title="Type">
          <TypeSamples />
        </GuideSection>
        <GuideSection title="Buttons">
          <ButtonSamples />
        </GuideSection>
        <GuideSection title="Messages">
          <MessageSamples />
        </GuideSection>
        <GuideSection title="Fields">
          <FieldSamples />
        </GuideSection>
        <GuideSection title="Form errors">
          <FormErrorSample />
        </GuideSection>
        <GuideSection title="Checkout sample">
          <CheckoutSample />
        </GuideSection>
      </div>
    </PageMain>
  );
}
