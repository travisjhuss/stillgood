import type { ComponentProps } from "react";

/**
 * A single-column form at a comfortable reading width. The browser's own error
 * bubbles are off, because each form lists its mistakes with ErrorSummary.
 */
export function FormLayout(props: Omit<ComponentProps<"form">, "className" | "noValidate">) {
  return <form noValidate className="flex max-w-xl flex-col gap-6" {...props} />;
}
