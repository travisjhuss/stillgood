import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/**
 * Calls the account endpoints from the browser. The account forms use this and
 * not server actions, because Better Auth's rate limits only cover its endpoints.
 */
export const authClient = createAuthClient({ plugins: [usernameClient()] });
