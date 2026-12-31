import type { NextConfig } from "next";
import { LOCAL_PHOTO_PATH } from "./src/lib/photo-storage/local-photo-folder";
import { readPhotoStorageConfig } from "./src/lib/photo-storage/photo-storage-config";
import { readJobSecret } from "./src/lib/scheduled-jobs/job-secret";
import { readStripeConfig } from "./src/lib/stripe/stripe-config";

const ONE_MONTH_SECONDS = 2_678_400;

// Read here too, so a deploy without a photo store fails before it goes live.
const photoStorage = readPhotoStorageConfig();
// These stop the build too: with a live Stripe key, or without a setting the live site needs.
readStripeConfig();
readJobSecret();

const nextConfig: NextConfig = {
  images: {
    // Only our own store, so nobody can use up the free image allowance with other pictures.
    remotePatterns:
      photoStorage.method === "blob"
        ? [{ protocol: "https", hostname: photoStorage.host, pathname: "/photos/**", search: "" }]
        : [],
    localPatterns: [{ pathname: `${LOCAL_PHOTO_PATH}**`, search: "" }],
    // Few sizes and a long life, because Vercel's free plan limits how many are made each month.
    imageSizes: [160, 320],
    deviceSizes: [640, 1080, 1600],
    minimumCacheTTL: ONE_MONTH_SECONDS,
  },
  experimental: {
    // Room for one photo (PHOTO_MAX_BYTES) and its form. Vercel refuses anything over 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
