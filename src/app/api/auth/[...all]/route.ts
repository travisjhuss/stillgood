import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

/** Better Auth's endpoints for sign-up, sign-in, email links and password resets. */
export const { GET, POST } = toNextJsHandler(auth);
