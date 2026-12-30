import { Message } from "./message";

type ErrorSummaryProps = {
  /** One entry per invalid field. fieldId is the id passed to the field. */
  errors: { fieldId: string; message: string }[];
};

/** Lists every problem in a form, with a link to each field. Shows nothing if there are none. */
export function ErrorSummary({ errors }: ErrorSummaryProps) {
  if (errors.length === 0) return null;

  return (
    <Message variant="error" title="Fix these to continue">
      <ul className="list-disc pl-5">
        {errors.map(({ fieldId, message }) => (
          <li key={fieldId}>
            {/* A plain link, because the browser then moves focus to the field itself. */}
            <a href={`#${fieldId}`} className="inline-flex min-h-11 items-center">
              {message}
            </a>
          </li>
        ))}
      </ul>
    </Message>
  );
}
