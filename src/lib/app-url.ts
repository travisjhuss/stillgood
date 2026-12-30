const LOCAL_URL = "http://localhost:3000";

type Environment = Record<string, string | undefined>;

/**
 * Returns the site's own address, used to build the links in emails. Vercel
 * gives each deployment its address without "https://".
 */
export function readAppUrl(env: Environment = process.env): string {
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  return env.APP_URL || LOCAL_URL;
}

/**
 * Returns every address this deployment answers on. Vercel also gives each
 * deployment a one-off address, and sign-in should work there too.
 */
export function readTrustedOrigins(env: Environment = process.env): string[] {
  const origins = [readAppUrl(env)];
  if (env.VERCEL_URL) origins.push(`https://${env.VERCEL_URL}`);
  return origins;
}
