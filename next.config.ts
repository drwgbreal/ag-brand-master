import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Keep unoptimized so <img> elements with crossOrigin="anonymous" work cleanly
    // with client-side <canvas> pixel extraction and html-to-image PNG/PDF exports.
    unoptimized: true,
  },
};

export default nextConfig;
