import { ErrorSummary } from "@/components/ui/error-summary";
import type { FieldError } from "@/components/ui/field-errors";
import { Message } from "@/components/ui/message";
import type { FormProblem } from "../auth-problems";

type FormFeedbackProps = { errors?: FieldError[]; problem?: FormProblem };

/** Shows what stopped an account form: mistakes in fields, or a problem with the request. */
export function FormFeedback({ errors = [], problem }: FormFeedbackProps) {
  return (
    <>
      <ErrorSummary errors={errors} />
      {problem && (
        <Message variant="error" title={problem.title}>
          <p>{problem.detail}</p>
        </Message>
      )}
    </>
  );
}
