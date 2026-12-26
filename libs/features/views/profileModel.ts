import { people } from "./model.ts";

export function handleError(value: string) {
  const key = value.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_][a-z0-9_.]{1,28}[a-z0-9_]$/.test(key) || key.includes(".."))
    return "شناسه باید ۳ تا ۳۰ حرف انگلیسی، عدد، نقطه یا زیرخط باشد.";
  if (people.slice(0, -1).some((p) => p[1] === key))
    return "این شناسه در نماها استفاده شده است.";
  return "";
}
export function normalizeHandle(value: string) {
  return value.trim().replace(/^@/, "").toLowerCase();
}
