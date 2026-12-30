import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db/client";
import { accounts, users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { readEmailsTo, waitForEmailLink } from "@/lib/email/testing/local-emails";
import {
  createSignedInAccount,
  newAccountDetails,
  openAuthLink,
  postToAuth,
  readCookies,
} from "./testing/test-accounts";

// Next.js only allows after() while it handles a request, so run the task right away.
vi.mock("next/server", () => ({ after: (task: Promise<unknown>) => task }));

afterAll(() => pool.end());

const CONFIRM = "Confirm your email for Stillgood";
const RESET = "Reset your Stillgood password";

const findUser = (email: string) => db.query.users.findFirst({ where: eq(users.email, email) });
const getSession = (cookie: string) => auth.api.getSession({ headers: new Headers({ cookie }) });
const requestReset = (email: string) =>
  postToAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
const readResetToken = async (email: string) => {
  const response = await openAuthLink(await waitForEmailLink(email, RESET));
  const location = new URL(response.headers.get("location") ?? "");
  return location.searchParams.get("token") ?? "";
};

describe("sign-up", () => {
  it("refuses an address outside the email limit, and saves nothing", async () => {
    const details = { ...newAccountDetails(), email: "stranger@example.org" };
    const response = await postToAuth("/sign-up/email", details);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "SIGN_UP_LIMITED" });
    expect(await findUser(details.email)).toBeUndefined();
  });

  it("stores a hash and not the password", async () => {
    const details = newAccountDetails();
    await postToAuth("/sign-up/email", details);
    const user = await findUser(details.email);
    const account = await db.query.accounts.findFirst({
      where: eq(accounts.userId, user?.id ?? ""),
    });
    expect(account?.password).toBeTruthy();
    expect(account?.password).not.toContain(details.password);
  });

  it("treats usernames that differ only by capitals as the same", async () => {
    const first = newAccountDetails();
    await postToAuth("/sign-up/email", first);
    const response = await postToAuth("/sign-up/email", {
      ...newAccountDetails(),
      username: first.username.toUpperCase(),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "USERNAME_IS_ALREADY_TAKEN" });
  });

  it("requires a username", async () => {
    const response = await postToAuth("/sign-up/email", {
      ...newAccountDetails(),
      username: undefined,
    });
    expect(response.status).toBe(400);
  });

  it("ignores a display name or confirmed email set by the request", async () => {
    const details = newAccountDetails();
    await postToAuth("/sign-up/email", {
      ...details,
      name: "Admin",
      displayUsername: "Admin",
      emailVerified: true,
    });
    expect(await findUser(details.email)).toMatchObject({
      name: details.username,
      displayUsername: details.username,
      emailVerified: false,
    });
  });

  it("answers the same way for an email that has an account, and emails its owner", async () => {
    const { email } = await createSignedInAccount();
    const repeat = await postToAuth("/sign-up/email", { ...newAccountDetails(), email });
    const fresh = await postToAuth("/sign-up/email", newAccountDetails());

    expect(repeat.status).toBe(fresh.status);
    const [repeatBody, freshBody] = [await repeat.json(), await fresh.json()];
    expect(Object.keys(repeatBody.user).sort()).toEqual(Object.keys(freshBody.user).sort());
    expect(repeatBody.token).toBe(freshBody.token);
    await waitForEmailLink(email, "You already have a Stillgood account");
  });
});

describe("confirming an email", () => {
  it("blocks sign-in until the email is confirmed, and sends a new link", async () => {
    const { email, password, ...details } = newAccountDetails();
    await postToAuth("/sign-up/email", { email, password, ...details });
    await waitForEmailLink(email, CONFIRM);

    const response = await postToAuth("/sign-in/email", { email, password });
    expect(response.status).toBe(403);
    expect(readCookies(response)).toBe("");
    await vi.waitFor(async () => expect(await readEmailsTo(email)).toHaveLength(2));
  });

  it("signs the person in from the link", async () => {
    const { cookie, email } = await createSignedInAccount();
    expect((await getSession(cookie))?.user).toMatchObject({ email, emailVerified: true });
  });

  it("refuses a changed link", async () => {
    const { email, ...details } = newAccountDetails();
    await postToAuth("/sign-up/email", { email, ...details });
    const link = new URL(await waitForEmailLink(email, CONFIRM));
    link.searchParams.set("token", `${link.searchParams.get("token")}x`);

    const response = await openAuthLink(link.href);
    expect(response.headers.get("location")).toContain("error=INVALID_TOKEN");
    expect(await findUser(email)).toMatchObject({ emailVerified: false });
  });
});

describe("password reset", () => {
  it("answers the same way whether or not the email has an account", async () => {
    const { email } = await createSignedInAccount();
    const known = await requestReset(email);
    const unknown = await requestReset(newAccountDetails().email);
    expect(unknown.status).toBe(known.status);
    expect(await unknown.json()).toEqual(await known.json());
  });

  it("changes the password once and signs out other sessions", async () => {
    const { email, password, cookie } = await createSignedInAccount();
    await requestReset(email);
    const token = await readResetToken(email);
    const newPassword = "another-test-password";

    const reset = await postToAuth("/reset-password", { token, newPassword });
    expect(reset.status).toBe(200);
    expect(await getSession(cookie)).toBeNull();
    expect((await postToAuth("/sign-in/email", { email, password })).status).toBe(401);
    expect((await postToAuth("/sign-in/email", { email, password: newPassword })).status).toBe(200);

    const secondUse = await postToAuth("/reset-password", { token, newPassword: "third-password" });
    expect(secondUse.status).toBe(400);
  });

  it("refuses an expired link", async () => {
    const { email } = await createSignedInAccount();
    await requestReset(email);
    const token = await readResetToken(email);

    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60 * 1000 });
    try {
      const response = await postToAuth("/reset-password", { token, newPassword: "too-late-now" });
      expect(response.status).toBe(400);
    } finally {
      vi.useRealTimers();
    }
  });
});

it.each(["/sign-in/username", "/is-username-available", "/update-user"])(
  "keeps the unused endpoint %s closed",
  async (path) => {
    const { cookie } = await createSignedInAccount();
    expect((await postToAuth(path, { username: "someone_else" }, cookie)).status).toBe(404);
  },
);
