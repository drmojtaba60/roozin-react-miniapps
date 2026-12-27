import assert from "node:assert/strict";

const [origin, sha] = process.argv.slice(2);
const base = new URL(origin);
if (base.protocol !== "https:" && base.hostname !== "127.0.0.1")
  throw Error("HTTPS required");

async function get(path, status = 200) {
  const res = await fetch(new URL(path, base), {
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  assert.equal(res.status, status, path + " returned " + res.status);
  return res;
}

for (let attempt = 1; ; attempt++) {
  try {
    assert.equal((await (await get("/revision.txt")).text()).trim(), sha);
    const health = await (await get("/api/v1/health")).json();
    assert.deepEqual(health, { status: "ok", demo: false });
    await get("/api/v1/admin/users", 401);
    await get("/api/v1/customer/me", 401);
    for (const route of ["customer/profile", "admin/users", "pwa/profile"]) {
      const panel = route.split("/")[0];
      const html = await (await get("/" + route + "/")).text();
      const script = html.match(/src="([^"]+\.js)"/)?.[1];
      assert.ok(script?.startsWith("/" + panel + "/assets/"), route);
      await get(script);
      await get("/" + panel + "/");
    }
    await get("/pwa/sw.js");
    await get("/pwa/manifest.webmanifest");
    console.log("Verified production routes, assets, session guards and revision", sha);
    break;
  } catch (error) {
    if (attempt >= (base.protocol === "https:" ? 36 : 8)) throw error;
    await new Promise(resolve => setTimeout(resolve, base.protocol === "https:" ? 5000 : 1000));
  }
}
