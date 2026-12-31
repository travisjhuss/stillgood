import { randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Makes the secret end of a private order link. Far too long to guess. */
export function createOrderToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** Says whether text could be an order token, so nonsense never reaches the database. */
export function isOrderToken(text: string): boolean {
  return TOKEN_PATTERN.test(text);
}
