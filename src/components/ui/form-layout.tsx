import type { ComponentProps } from "react";

/**
 * A single-column form. The page sets its width. The browser's own error
 * bubbles are off, because each form lists its mistakes with ErrorSummary.
 */
export function FormLayout(props: Omit<ComponentProps<"form">, "className" | "noValidate">) {
  return <form noValidate className="flex flex-col gap-6" {...props} />;
}
