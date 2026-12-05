import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hides the Next.js "N" button in the bottom-left corner during `npm run dev`.
  // Compile and runtime errors still pop up as usual.
  devIndicators: false,
  images: {
    // Thumbnails and avatars are served from Supabase Storage's public URLs.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
