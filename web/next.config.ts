import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Serve Shopify CDN images directly (bypasses Vercel's image-optimization
    // quota that was returning HTTP 402 and blanking product images).
    loader: "custom",
    loaderFile: "./image-loader.ts",
  },
  // One address for search engines: www.thamanvi.com → thamanvi.com (the
  // canonical used by the sitemap, canonical tags and structured data).
  // /api/* is left alone so webhooks configured on www (e.g. Razorpay) keep
  // working — webhook senders often don't follow redirects.
  async redirects() {
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "www.thamanvi.com" }],
        destination: "https://thamanvi.com/:path",
        permanent: true,
      },
    ];
  },
  experimental: {
    serverActions: { allowedOrigins: ["localhost:3000"] },
  },
};

export default nextConfig;
