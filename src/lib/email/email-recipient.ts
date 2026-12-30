/**
 * Decides which inbox an email goes to, or returns null if it may not be sent.
 *
 * While Stillgood has no domain, only one inbox may get email. Versions of that
 * address with a tag, such as name+seller2@example.com, are allowed too and go
 * to the same inbox, so one person can test several accounts.
 */
export function resolveRecipient(address: string, allowedRecipient: string | null): string | null {
  if (!allowedRecipient) return address;
  return removeTag(address) === allowedRecipient.toLowerCase() ? allowedRecipient : null;
}

/** Turns name+tag@example.com into name@example.com. */
function removeTag(address: string): string {
  return address.toLowerCase().replace(/^([^+@]+)\+[^@]*@/, "$1@");
}
