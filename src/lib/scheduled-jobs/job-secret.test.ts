import { expect, it } from "vitest";
import { isJobRequest, readJobSecret } from "./job-secret";

const SECRET = "only-for-tests-and-long-enough";
const request = (authorization?: string) =>
  new Request("http://localhost/api/jobs", { headers: authorization ? { authorization } : {} });

it("lets only the scheduler start a job", () => {
  expect(isJobRequest(request(`Bearer ${SECRET}`), SECRET)).toBe(true);
  expect(isJobRequest(request(`Bearer ${SECRET}x`), SECRET)).toBe(false);
  expect(isJobRequest(request(), SECRET)).toBe(false);
});

it("lets nobody start a job when there is no secret", () => {
  expect(isJobRequest(request("Bearer "), null)).toBe(false);
  expect(isJobRequest(request("Bearer null"), null)).toBe(false);
});

it("needs a long secret on the live site", () => {
  expect(readJobSecret({})).toBeNull();
  expect(readJobSecret({ CRON_SECRET: SECRET })).toBe(SECRET);
  expect(() => readJobSecret({ CRON_SECRET: "short" })).toThrow("at least 16");
  expect(() => readJobSecret({ VERCEL_ENV: "production" })).toThrow("CRON_SECRET is not set");
});
