import { routeNames } from "./libs/shared/routes";
import type { Plugin } from "vite";
import tailwind from "@tailwindcss/vite";

// تبدیل خودکار JSX در esbuild با گزینهٔ react-jsx در tsconfig هماهنگ است.
// در نتیجه فایل‌های TSX برای استفاده از JSX به وارد کردن دستی React نیاز ندارند.
export default {
  base: process.env.VITE_BASE || "/",
  plugins: [
    tailwind(),
    {
      name: "static-route-entries",
      enforce: "post",
      generateBundle(_, bundle) {
        const entry = bundle["index.html"];
        if (entry?.type !== "asset") throw new Error("Missing index.html");
        for (const route of routeNames) {
          this.emitFile({ type: "asset", fileName: route + "/index.html", source: entry.source });
        }
      },
    } satisfies Plugin,
  ],
  build: { manifest: true },
  esbuild: { jsx: "automatic" },
};
