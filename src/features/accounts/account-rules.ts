import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
const USERNAME_PATTERN = /^[a-zA-Z0-9_.]+$/;

const USERNAME_MESSAGE = `Use ${USERNAME_MIN_LENGTH} to ${USERNAME_MAX_LENGTH} letters, numbers, dots or underscores.`;

/** Checks an email address and takes spaces off its ends. */
export const emailRule = z.string().trim().pipe(z.email("Enter an email address, such as you@example.com."));
const username = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH, USERNAME_MESSAGE)
  .max(USERNAME_MAX_LENGTH, USERNAME_MESSAGE)
  .regex(USERNAME_PATTERN, USERNAME_MESSAGE);
const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters for your password.`);

// The browser uses these to explain mistakes early. Better Auth checks again on the server.
export const signUpSchema = z.object({ email: emailRule, username, password: newPassword });
export const signInSchema = z.object({
  email: emailRule,
  password: z.string().min(1, "Enter your password."),
});
export const emailSchema = z.object({ email: emailRule });
export const newPasswordSchema = z.object({ password: newPassword });
