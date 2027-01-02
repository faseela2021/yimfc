import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const repo = path.resolve(import.meta.dirname, "..");

// Builds the attendance screens (src/attendance-app) into plain files that go inside the APK.
export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, repo)["VITE_SUPABASE_URL"];
  if (!backend) throw new Error("VITE_SUPABASE_URL is missing.");
  return {
    root: path.join(repo, "android/web"),
    envDir: repo,
    publicDir: false,
    plugins: [
      react(),
      tailwindcss(),
      {
        // The app only ever runs its own files and talks to the club's backend.
        name: "content-security-policy",
        apply: "build",
        transformIndexHtml: () => [
          {
            tag: "meta",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content: `default-src 'self'; connect-src ${new URL(backend).origin}`,
            },
            injectTo: "head-prepend",
          },
        ],
      },
    ],
    resolve: {
      alias: {
        "/@attendance-app": path.join(repo, "src/attendance-app"),
        "@": path.join(repo, "src"),
      },
    },
    build: { outDir: path.join(repo, "android/build/assets"), emptyOutDir: true },
  };
});
