/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  // Defense-in-depth HTTP headers applied to every response. CSP is
  // intentionally permissive for Stripe's hosted iframes, which is a
  // required exception for tokenized card entry to work at all.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
              "script-src 'self' https://js.stripe.com 'unsafe-inline'",
              "connect-src 'self' https://api.stripe.com",
              "img-src 'self' data: https://images.unsplash.com",
              "style-src 'self' 'unsafe-inline'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
