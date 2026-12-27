import test from "node:test";
import assert from "node:assert/strict";
import { AxiosError, CanceledError } from "axios";
import { apiError, HttpError } from "../../libs/enterprise/data/http.ts";
import { memberApi, mapMember, mapPage } from "../../libs/enterprise/data/memberApi.ts";

const user = {
  id: 1, name: "سارا", city: "تهران", role: "customer",
  email: "sample@example.test", version: 1, hasAvatar: false,
};
test("project only known fields and trim text", () => {
  const item = { ...user, name: " سارا ", internal: true };
  assert.deepEqual(mapMember(item), user);
  assert.deepEqual(mapPage({ items: [item], total: 3 }), { items: [user], total: 3 });
});
test("reject malformed responses before updating the store", () => {
  for (const item of [null, {}, {...user, role:"root"}, {...user, version:"1"}, {...user, hasAvatar:0}]) {
    assert.throws(() => mapPage({items:[item],total:1}), {kind:"invalid"});
  }
  assert.throws(() => mapPage({items:[user],total:0}), HttpError);
});
test("map problem details without exposing server exception text", () => {
  const error = status => apiError(new AxiosError("failure", undefined, undefined, undefined,
    {status, data:{detail:"conflict"}}));
  assert.equal(error(409).status, 409);
  assert.equal(error(409).message, "conflict");
  assert.notEqual(error(500).message, "conflict");
});
test("distinguish cancellation, network and timeout", async () => {
  assert.equal(apiError(new CanceledError()).kind, "cancelled");
  assert.equal(apiError(new AxiosError("offline","ERR_NETWORK")).kind, "network");
  assert.equal(apiError(new AxiosError("timeout","ECONNABORTED")).kind, "timeout");
  await assert.rejects(memberApi.users({page:1,size:9,q:""}, AbortSignal.abort()), {kind:"cancelled"});
});
