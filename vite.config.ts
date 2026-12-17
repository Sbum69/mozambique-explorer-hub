// Build and dev config without Lovable (docs/LEAVE-LOVABLE.md, A1).
//
// Two paths:
// - Inside Lovable's build (LOVABLE_SANDBOX=1 or DEV_SERVER__PROJECT_PATH set, which only Lovable's
//   publishing and editor sandboxes do), the config comes from @lovable.dev/vite-tanstack-config with
//   the same options as before, so what Lovable publishes does not change. It leaves in phase B, when
//   Lovable no longer publishes.
// - Everywhere else (local, CI, our own deploy), the explicit config below. It reproduces what that
//   package did outside Lovable: Tailwind, tsconfig paths, TanStack Start (with import protection),
//   Nitro for a Cloudflare Worker (build only), React, VITE_* env, lightningcss, the @ alias, React
//   dedupe, and the dev server on port 8080. Left out on purpose: Lovable's dev tooling (devtools
//   source injection, error overlays for its editor, asset proxy, HMR gate).
import path from "node:path";
import { loadEnv, mergeConfig, type ConfigEnv, type UserConfig } from "vite";

// Server routes (e.g. /lovable/email/*) need non-VITE_ env vars such as
// SUPABASE_SERVICE_ROLE_KEY. Load them into process.env for server-side code
// only — never add these keys to envDefine, or secrets would leak into the
// client bundle.
const serverEnv = loadEnv(
  process.env.NODE_ENV === "production" ? "production" : "development",
  process.cwd(),
  "",
);
Object.assign(process.env, serverEnv);

/** Our own settings, used by both paths. */
export const PROJECT_VITE_CONFIG: UserConfig = {
  resolve: {
    alias: {
      // Pin entities to the hoisted v4.5.0 copy: a nested v7 copy breaks SSR
      // because v7 removed ./lib/decode.js.
      "entities/lib/decode.js": path.resolve(__dirname, "node_modules/entities/lib/decode.js"),
      "entities/lib/encode.js": path.resolve(__dirname, "node_modules/entities/lib/encode.js"),
    },
  },
  environments: {
    client: {
      build: {
        rollupOptions: {
          output: {
            // lucide-react otherwise becomes one tiny chunk per icon (dozens of extra requests on
            // every page, each paying mobile latency): keep the icons together in one file.
            manualChunks(id: string) {
              if (id.includes("node_modules/lucide-react")) return "icons";
            },
          },
        },
      },
    },
  },
};

/** True only in Lovable's build and editor sandboxes (same test as the Lovable package). */
export function isLovableSandbox(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.LOVABLE_SANDBOX === "1" || !!env.DEV_SERVER__PROJECT_PATH;
}

async function ownConfig({ command, mode }: ConfigEnv): Promise<UserConfig> {
  const [
    { default: tailwindcss },
    { default: tsConfigPaths },
    { tanstackStart },
    { default: viteReact },
  ] = await Promise.all([
    import("@tailwindcss/vite"),
    import("vite-tsconfig-paths"),
    import("@tanstack/react-start/plugin/vite"),
    import("@vitejs/plugin-react"),
  ]);

  const plugins = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
  ];
  if (command === "build") {
    const { nitro } = await import("nitro/vite");
    plugins.push(nitro({ defaultPreset: "cloudflare-module" }));
  }
  plugins.push(viteReact());

  // VITE_* variables are replaced at build time (the browser bundle sees only these).
  const define: Record<string, string> = {};
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), "VITE_"))) {
    define[`import.meta.env.${key}`] = JSON.stringify(value);
  }
  const isDevBuild = command === "build" && mode === "development";

  const base: UserConfig = {
    define,
    ...(isDevBuild
      ? {
          environments: {
            client: { define: { "process.env.NODE_ENV": JSON.stringify("development") } },
          },
          esbuild: { keepNames: true },
        }
      : {}),
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      ignoreOutdatedRequests: true,
    },
    plugins,
  };
  const merged = mergeConfig(
    { server: { host: "::", port: 8080 } },
    mergeConfig(base, PROJECT_VITE_CONFIG),
  );
  return mergeConfig(merged, {
    server: { watch: { awaitWriteFinish: { stabilityThreshold: 1000, pollInterval: 100 } } },
  });
}

export default async (env: ConfigEnv): Promise<UserConfig> => {
  if (isLovableSandbox()) {
    const { defineConfig } = await import("@lovable.dev/vite-tanstack-config");
    return defineConfig({ vite: PROJECT_VITE_CONFIG })(env);
  }
  return ownConfig(env);
};
