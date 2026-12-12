import type { NextConfig } from "next";

// Avatars use browser <img> elements. Do not expose an arbitrary remote image proxy.
const nextConfig: NextConfig = { devIndicators: false };
export default nextConfig;
