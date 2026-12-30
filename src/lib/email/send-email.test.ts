import { afterEach, beforeEach, expect, it, vi } from "vitest";

const EMAIL = { to: "seller+two@example.com", subject: "Hello", text: "Hi", html: "<p>Hi</p>" };
const fetchMock = vi.fn<typeof fetch>();

/** Loads the module again, because it reads its settings once at startup. */
async function loadWithResend() {
  vi.resetModules();
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("EMAIL_FROM", "Stillgood <onboarding@resend.dev>");
  vi.stubEnv("EMAIL_ALLOWED_RECIPIENT", "seller@example.com");
  return import("./send-email");
}

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

it("sends through Resend to the allowed inbox", async () => {
  fetchMock.mockResolvedValue(new Response("{}"));
  const { sendEmail } = await loadWithResend();
  await sendEmail(EMAIL);

  const [url, options] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe("https://api.resend.com/emails");
  expect(options?.headers).toMatchObject({ Authorization: "Bearer test-key" });
  expect(JSON.parse(String(options?.body))).toMatchObject({
    from: "Stillgood <onboarding@resend.dev>",
    to: "seller@example.com",
    subject: "Hello",
  });
});

it("never contacts Resend for any other address", async () => {
  const { sendEmail } = await loadWithResend();
  await expect(sendEmail({ ...EMAIL, to: "stranger@example.org" })).rejects.toThrow("not allowed");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("reports a refusal without repeating the address", async () => {
  fetchMock.mockResolvedValue(new Response("seller@example.com is bad", { status: 403 }));
  const { sendEmail } = await loadWithResend();
  await expect(sendEmail(EMAIL)).rejects.toThrow("Email not sent: Resend answered 403.");
});
