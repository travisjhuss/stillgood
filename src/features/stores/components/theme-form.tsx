"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { ColorField } from "@/components/ui/color-field";
import { CheckboxField } from "@/components/ui/field";
import { FormLayout } from "@/components/ui/form-layout";
import { Message } from "@/components/ui/message";
import { TextLink } from "@/components/ui/text-link";
import { STORE_FONT_NAMES, type StoreFontId } from "@/styles/store-font-names";
import { STORE_FONT_FAMILIES } from "@/styles/store-fonts";
import {
  OWN_STYLE_FONTS,
  STORE_PRESETS,
  getStorePreset,
  type StoreColors,
  type StorePresetId,
} from "@/styles/store-presets";
import { saveThemeAction } from "../store-actions";
import { publicStorePath } from "../store-paths";
import type { StoreTheme } from "../store-theme";
import { toStoreTheme, toThemeChoices, withStyle, type ThemeChoices } from "../store-theme-choices";
import { ThemePreview } from "./theme-preview";

const STYLE_CHOICES = [
  ...Object.entries(STORE_PRESETS).map(([value, { label }]) => ({
    value: value as StorePresetId,
    label,
  })),
  { value: "own" as const, label: "My own colors" },
];

const toFontChoices = (fonts: readonly StoreFontId[]) =>
  fonts.map((value) => ({
    value: value as string,
    label: STORE_FONT_NAMES[value],
    labelStyle: { fontFamily: STORE_FONT_FAMILIES[value] },
  }));

type ThemeFormProps = {
  store: { name: string; slug: string; bio: string };
  /** The saved style, or null if the seller has not picked one. */
  savedTheme: StoreTheme | null;
};

/** Lets a seller pick a preset, or their own colors and font, next to a live preview. */
export function ThemeForm({ store, savedTheme }: ThemeFormProps) {
  const [choices, setChoices] = useState(() => toThemeChoices(savedTheme));
  const [state, save, isSaving] = useActionState(saveThemeAction, {});
  const change = (changes: Partial<ThemeChoices>) => setChoices({ ...choices, ...changes });
  const preset = choices.style === "own" ? null : getStorePreset(choices.style);

  // Not a form action, because React clears a form after those and would undo the choices.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    startTransition(() => save(toStoreTheme(choices)));
  };

  return (
    <FormLayout onSubmit={submit}>
      <ThemePreview store={store} theme={toStoreTheme(choices)} />
      <ChoiceGroup
        name="style"
        legend="Style"
        choices={STYLE_CHOICES}
        chosen={choices.style}
        onChoose={(style) => setChoices(withStyle(choices, style))}
      />
      {preset ? (
        <ChoiceGroup
          name="palette"
          legend="Colors"
          choices={Object.entries(preset.palettes).map(([value, { label, colors }]) => ({
            value,
            label,
            sample: <ColorSample colors={colors} />,
          }))}
          chosen={choices.palette}
          onChoose={(palette) => change({ palette })}
        />
      ) : (
        <div>
          <ColorField
            id="primary"
            label="Primary color"
            value={choices.primary}
            onChange={(primary) => change({ primary })}
          />
          <CheckboxField
            label="Add an accent color"
            checked={choices.hasAccent}
            onChange={(event) => change({ hasAccent: event.target.checked })}
          />
          {choices.hasAccent && (
            <ColorField
              id="accent"
              label="Accent color"
              value={choices.accent}
              onChange={(accent) => change({ accent })}
            />
          )}
          <p className="pt-2 text-small text-muted">
            Header text turns black or white by itself, so it stays readable. The accent is used
            for the band and photo frames.
          </p>
        </div>
      )}
      <ChoiceGroup
        name="font"
        legend="Store name font"
        choices={toFontChoices(preset ? preset.nameFonts : OWN_STYLE_FONTS)}
        chosen={choices.font}
        onChoose={(font) => change({ font })}
      />
      {/* aria-disabled and not disabled, because a disabled button loses keyboard focus. */}
      <Button type="submit" aria-disabled={isSaving}>
        {isSaving ? "Saving" : "Save style"}
      </Button>
      {!isSaving && state.saved && (
        <Message variant="notice" title="Your style is saved.">
          <TextLink href={publicStorePath(store.slug)}>View your store</TextLink>
        </Message>
      )}
      {!isSaving && state.error && <Message variant="error" title={state.error} />}
    </FormLayout>
  );
}

/** A swatch split between a palette's header and accent colors. */
function ColorSample({ colors }: { colors: StoreColors }) {
  return (
    <span aria-hidden="true" className="flex size-5.5 border border-ink">
      <span className="flex-1" style={{ background: colors.header }} />
      <span className="flex-1" style={{ background: colors.accent }} />
    </span>
  );
}
