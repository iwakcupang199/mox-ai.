import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const source = await readFile(new URL("./worker.js", import.meta.url), "utf8");
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const env = {};
async function call(path, method="GET", body) {
  const req = new Request("https://unit.test" + path, {
    method,
    headers: body === undefined ? {} : {"Content-Type":"application/json"},
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const res = await worker.fetch(req, env);
  let data = null;
  if ((res.headers.get("content-type") || "").includes("application/json")) data = await res.json();
  return {res,data};
}
const health = await call("/health");
assert.equal(health.res.status, 200);
assert.equal(health.data.ok, true);
assert.equal(health.data.aiConfigured, false);
assert.equal(health.data.tiktokConfigured, false);
const add = await call("/v1/tools/calculate", "POST", {a: 12, b: 5, op: "+"});
assert.equal(add.res.status, 200); assert.equal(add.data.value, 17);
const divideZero = await call("/v1/tools/calculate", "POST", {a: 1, b: 0, op: "/"});
assert.equal(divideZero.res.status, 400);
const invalid = await call("/v1/tools/calculate", "POST", {a: "x", b: 2, op: "+"});
assert.equal(invalid.res.status, 400);
const aiMissing = await call("/v1/ai/chat", "POST", {message: "test"});
assert.equal(aiMissing.res.status, 503);
const connectMissing = await call("/v1/tiktok/connect");
assert.equal(connectMissing.res.status, 503);
const status = await call("/v1/tiktok/status");
assert.equal(status.res.status, 200); assert.equal(status.data.connected, false);
const missing = await call("/no-such-route");
assert.equal(missing.res.status, 404);
const preflight = await worker.fetch(new Request("https://unit.test/health", {method:"OPTIONS"}), env);
assert.equal(preflight.status, 200);
console.log("PASS: 9 Worker smoke tests (health, calculator valid/invalid, AI config guard, TikTok config guard/status, 404, CORS preflight).");
