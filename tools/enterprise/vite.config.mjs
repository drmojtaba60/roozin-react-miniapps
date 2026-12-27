import tailwind from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const panels = ["customer", "admin", "pwa"];
function routes(preview) {
  return (server) => {
    server.middlewares.use((req, res, next) => {
      const path = req.url.split("?")[0];
      if (path === "/" || panels.includes(path.slice(1))) {
        res.writeHead(302, {
          Location: path === "/" ? "/customer/" : path + "/",
        });
        res.end();
        return;
      }
      const id = path.split("/")[1];
      if (panels.includes(id) && !path.includes("."))
        req.url = (preview ? "/" : "/apps/") + id + "/index.html";
      else if (
        !preview &&
        id === "pwa" &&
        /\.(svg|png|webmanifest)$/.test(path)
      )
        req.url = "/apps/pwa/public/" + path.split("/").pop();
      next();
    });
  };
}
export default defineConfig(({ command, mode }) => {
  const build = command === "build";
  if (build && !panels.includes(mode)) throw Error("Unknown panel");
  return {
    root: build ? "apps/" + mode : ".",
    base: build ? "/" + mode + "/" : "/",
    publicDir: build ? "public" : false,
    appType: "mpa",
    server: {
      fs: {deny:[".env",".env.*","*.{crt,pem}","**/.git/**","**/server/**","**/App_Data/**","**/*.sqlite*"]},
      proxy: { "/api": "http://127.0.0.1:5184" }
    },
    preview: { proxy: { "/api": "http://127.0.0.1:5184" } },
    cacheDir: "node_modules/.vite/enterprise-" + mode,
    esbuild: { jsx: "automatic" },
    build: {
      outDir: build ? "../../dist/enterprise/" + mode : "dist/enterprise",
      emptyOutDir: true,
    },
    plugins: [
      tailwind(),
      {
        name: "enterprise-routes",
        transformIndexHtml: {
          order: "pre",
          handler(html, ctx) {
            if (build) return html;
            const panel = ctx.path.split("/")[2];
            return html.replace("./main.tsx", "/apps/" + panel + "/main.tsx");
          },
        },
        configureServer: routes(false),
        configurePreviewServer: routes(true),
        generateBundle(_, bundle) {
          if (mode !== "pwa") return;
          const template = readFileSync("tools/enterprise/worker.js", "utf8");
          const files = [
            ...new Set([
              "index.html",
              ...Object.keys(bundle),
              "manifest.webmanifest",
              "icon.svg",
              "icon-192.png",
              "icon-512.png",
            ]),
          ].map((f) => "/pwa/" + f);
          const hash = createHash("sha256")
            .update(template + files.join())
            .update(readFileSync("apps/pwa/index.html"))
            .update(readFileSync("apps/pwa/public/icon-192.png"))
            .update(readFileSync("apps/pwa/public/icon-512.png"))
            .update(readFileSync("apps/pwa/public/manifest.webmanifest"))
            .digest("hex")
            .slice(0, 16);
          this.emitFile({
            type: "asset",
            fileName: "sw.js",
            source: template
              .replace("__VERSION__", hash)
              .replace("__FILES__", JSON.stringify(files)),
          });
        },
      },
    ],
  };
});
