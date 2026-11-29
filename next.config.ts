import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  turbopack: { root: path.join(__dirname) },
  // The script route reads these from disk, so ship them with the function.
  outputFileTracingIncludes: { "/daily-games.user.js": ["./src/userscript/*.js"] },
};
export default nextConfig;
