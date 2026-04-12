import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow all LAN origins for multi-device testing (phones, tablets)
  allowedDevOrigins: [
    "192.168.*.*",   // standard home/office LAN
    "10.*.*.*",      // corporate / VPN subnets
    "172.16.*.*",    // docker / other private ranges
    "localhost",
    "127.0.0.1",
  ],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "api.qrserver.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },
  // Fix: Turbopack was detecting the parent Beat/ dir as workspace root
  // because of a stale package-lock.json there, causing tailwindcss to
  // resolve from the wrong directory.
  turbopack: {
    root: __dirname,
    resolveAlias: {
      tailwindcss: path.resolve(__dirname, "node_modules/tailwindcss"),
    },
  },
};

export default nextConfig;
