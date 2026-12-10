import vinext from "vinext";
import { defineConfig, loadEnv } from "vite";
import { createSeoConfig } from "./lib/seo/config";
import { readExecutionProfile } from "./scripts/execution-profile.mjs";
import { configureToolEnvironment } from "./scripts/tool-environment.mjs";
import { sites } from "./scripts/vite/sites-vite-plugin";

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const managedLinux = readExecutionProfile() === "managed-linux";

export default defineConfig(async ({ mode }) => {
  configureToolEnvironment(process.cwd());
  const publicEnv = loadEnv(mode, process.cwd(), ['SITE_URL', 'SEO_INDEXABLE']);
  const seo = createSeoConfig(publicEnv.SITE_URL, publicEnv.SEO_INDEXABLE);

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    define: {
      'process.env.SITE_URL': JSON.stringify(seo.origin),
      'process.env.SEO_INDEXABLE': JSON.stringify(String(seo.indexable)),
    },
    server: {
      host: managedLinux ? "0.0.0.0" : "127.0.0.1",
      ...(managedLinux ? { allowedHosts: ["terminal.local"] } : {}),
      strictPort: true,
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/.sites-runtime/**",
        ],
      },
      watch: {
        ignored: ["**/.sites-runtime/**"],
        ...(isCodexSeatbeltSandbox
          ? { useFsEvents: false, usePolling: true }
          : {}),
      },
    },
    plugins: [
      vinext(),
      sites({ portable: !managedLinux }),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
        config: {
          main: "./worker/index.ts",
          compatibility_flags: ["nodejs_compat"],
        },
      }),
    ],
  };
});
