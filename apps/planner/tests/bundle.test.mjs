import { routeNames } from "../../../libs/shared/routes.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const entry = "index.html";
// داده‌های مشترک دو نسخه ممکن است باعث تولید کلید هش‌دار برای TeamPage شوند.
const team = manifest[entry].dynamicImports.find(
  (key) => manifest[key].name === "TeamPage",
);
assert.ok(team, "Missing dynamic TeamPage entry");
const routes = [
  "libs/features/dashboard/index.ts",
  ...["Calendar", "Tasks", "Notes", "Habits", "Expenses"].map(
    (name) => `libs/features/${name.toLowerCase()}/ui/views/${name}.tsx`,
  ),
  "libs/features/shop/index.tsx",
  "libs/features/doctor/index.tsx",
  "libs/features/chat/index.tsx",
  "libs/features/forum/index.tsx",
  "libs/features/builder/index.tsx",
  "libs/features/crm/index.tsx",
  "libs/features/Gantt.tsx",
  "libs/features/FormBuilder.tsx",
  "libs/features/Whiteboard.tsx",
  "libs/features/Flows.tsx",
  "libs/features/Market.tsx",
  "libs/features/pomodoro/index.tsx",
  "libs/features/fitness/index.tsx",
  "libs/features/views/index.tsx",
  "libs/features/comments/index.tsx",
  "libs/features/karbon/index.tsx",
  team,
  "libs/shared/gallery.tsx",
];

// فقط وابستگی‌های ایستا هنگام ورود دریافت می‌شوند. فایل مشترک یک بار حساب می‌شود.
function scripts(key, files = new Set()) {
  const chunk = manifest[key];
  assert.ok(chunk, `Missing chunk: ${key}`);
  if (files.has(chunk.file)) return files;
  files.add(chunk.file);
  for (const dep of chunk.imports ?? []) scripts(dep, files);
  return files;
}

function measure(files) {
  let raw = 0,
    gzip = 0;
  for (const file of files) {
    const bytes = readFileSync("dist/" + file);
    raw += bytes.length;
    gzip += gzipSync(bytes).length;
  }
  return { raw, gzip };
}

test("حجم جاوااسکریپت اولیه با تمام وابستگی‌های ایستا", (t) => {
  const { raw, gzip } = measure(scripts(entry));
  t.diagnostic(`Initial JS: ${raw} bytes, gzip: ${gzip} bytes`);
  assert.ok(raw <= 410000, `Initial JS: ${raw} > 410000`);
  assert.ok(gzip <= 130000, `Initial gzip: ${gzip} > 130000`);
});

for (const route of routes) {
  test("بارگذاری مستقل " + route, (t) => {
    assert.ok(manifest[entry].dynamicImports.includes(route));
    assert.ok(manifest[route].isDynamicEntry);
    const initial = scripts(entry);
    const extra = scripts(route);
    for (const file of initial) extra.delete(file);
    assert.ok(extra.has(manifest[route].file));
    for (const other of routes) {
      if (other !== route) assert.ok(!extra.has(manifest[other].file), other);
    }
    const { raw, gzip } = measure(extra);
    t.diagnostic(`Additional JS: ${raw} bytes, gzip: ${gzip} bytes`);
  });
}

test("تصاویر محلی کاروسل در خروجی انتشار موجودند", () => {
  const html = readFileSync("dist/ui/index.html", "utf8");
  const base = html.match(/href="([^"]*?)favicon\.ico"/)?.[1];
  assert.ok(base?.startsWith("/"));
  const gallery = readFileSync("dist/" + manifest["libs/shared/gallery.tsx"].file, "utf8");
  for (const name of ["lake", "sand", "night", "sea"]) {
    assert.ok(gallery.includes(base + "carousel/" + name + ".svg"), name);
    const svg = readFileSync(`dist/carousel/${name}.svg`, "utf8");
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /<\/svg>\s*$/);
  }
});

test("نسخهٔ قبلی اسلایدرهای تیم فقط با درخواست کاربر بارگذاری می‌شود", () => {
  const classic = "apps/planner/ClassicTeamRails.tsx";
  assert.ok(manifest[team].dynamicImports.includes(classic));
  assert.ok(!scripts(team).has(manifest[classic].file));
  for (const file of scripts(team)) assert.doesNotMatch(file, /embla/i);
});

test("static entry points for direct navigation on Pages", () => {
  const html = readFileSync("dist/index.html", "utf8");
  for (const route of routeNames) {
    assert.equal(readFileSync("dist/" + route + "/index.html", "utf8"), html);
  }
});
