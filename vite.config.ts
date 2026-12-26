import tailwind from "@tailwindcss/vite";

// تبدیل خودکار JSX در esbuild با گزینهٔ react-jsx در tsconfig هماهنگ است.
// در نتیجه فایل‌های TSX برای استفاده از JSX به وارد کردن دستی React نیاز ندارند.
export default {
  base: process.env.VITE_BASE || "/",
  plugins: [tailwind()],
  build: { manifest: true },
  esbuild: { jsx: "automatic" },
};
