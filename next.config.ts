import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

// Sent with every page and file: the privacy and safety a site that keeps
// nothing about its visitors should state. No full Content-Security-Policy yet
// (next-themes' inline script needs a hash or a nonce): later, on its own.
const securityHeaders = [
  // An address of ours never travels to another site (the legacy's choice).
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No other site may show ours in a frame.
  { key: "X-Frame-Options", value: "DENY" },
  // The site uses none of these; nothing it loads may ask for them.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
