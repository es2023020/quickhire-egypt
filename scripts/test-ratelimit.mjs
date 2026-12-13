import { enforceRateLimits, sendRateLimited, APPLY_RULES, UPLOAD_RULES, clientIp } from "../.tmp/ratelimit.mjs";

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra ?? ""); }
}

// 1. Counter call errors: the application must still go through.
const broken = { rpc: async () => ({ data: null, error: { message: "relation does not exist" } }) };
const open = await enforceRateLimits(broken, APPLY_RULES("203.0.113.9", "+201000000001"));
check("fail-open when the counter call errors", open.ok === true, JSON.stringify(open));

// 2. Counter call throws: also fail open, no exception escapes.
const thrower = { rpc: async () => { throw new Error("network down"); } };
let threw = false, res2 = null;
try { res2 = await enforceRateLimits(thrower, APPLY_RULES("203.0.113.9", "+201000000001")); } catch { threw = true; }
check("fail-open when the counter call throws", !threw && res2 && res2.ok === true, String(res2));

// 3. Under the limit.
const under = { rpc: async () => ({ data: [{ allowed: true, hits: 3, retry_after: 900 }], error: null }) };
const ok = await enforceRateLimits(under, APPLY_RULES("203.0.113.9", "+201000000001"));
check("allowed when under the limit", ok.ok === true);

// 4. Over the limit: plain sentence, real wait, no code or stack.
const over = { rpc: async () => ({ data: [{ allowed: false, hits: 21, retry_after: 720 }], error: null }) };
const blocked = await enforceRateLimits(over, APPLY_RULES("203.0.113.9", "+201000000001"));
check("blocked when over the limit", blocked.ok === false);
check("message is the plain sentence", blocked.ok === false &&
  blocked.message === "Too many applications have come from this connection in a short time. Please wait about 12 minutes and try again.",
  blocked.ok === false ? blocked.message : "");
check("no digits-only code or stack in the message", blocked.ok === false && !/\bat \w|Error:|429/.test(blocked.message));

// 5. The 429 response the client actually receives.
let status = null, body = null, headers = {};
const fakeRes = { setHeader: (k, v) => { headers[k] = v; }, status: (s) => ({ json: (b) => { status = s; body = b; } }) };
sendRateLimited(fakeRes, blocked);
check("status 429", status === 429, String(status));
check("Retry-After header set", headers["Retry-After"] === "720", JSON.stringify(headers));
check("body carries the sentence and the wait", body && body.error === blocked.message && body.retry_after_seconds === 720, JSON.stringify(body));

// 6. Upload wording is its own sentence.
const uploadBlocked = await enforceRateLimits(over, UPLOAD_RULES("203.0.113.9"),
  "Too many uploads have come from this connection in a short time. Please wait about {minutes} and try again.");
check("upload sentence used for uploads", uploadBlocked.ok === false && uploadBlocked.message.startsWith("Too many uploads"),
  uploadBlocked.ok === false ? uploadBlocked.message : "");

// 7. Every rule still gets counted even when one is already over.
let calls = 0;
const counting = { rpc: async () => { calls++; return { data: [{ allowed: calls < 2, hits: calls, retry_after: 600 }], error: null }; } };
const multi = await enforceRateLimits(counting, APPLY_RULES("203.0.113.9", "+201000000001"));
check("all four rules are checked", calls === 4, String(calls));
check("blocked when any rule trips", multi.ok === false);

// 8. Unknown client address is skipped rather than pooled into one bucket.
let unknownCalls = 0;
const unknown = { rpc: async () => { unknownCalls++; return { data: [{ allowed: true, hits: 1, retry_after: 60 }], error: null }; } };
await enforceRateLimits(unknown, APPLY_RULES("unknown", "+201000000001"));
check("unknown address is skipped, phone rules still count", unknownCalls === 2, String(unknownCalls));

// 9. Client address parsing.
check("x-forwarded-for first hop", clientIp({ headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" } }) === "203.0.113.9");
check("ipv4-mapped address unwrapped", clientIp({ headers: { "x-forwarded-for": "::ffff:198.51.100.7" } }) === "198.51.100.7");
check("missing header falls back to unknown", clientIp({ headers: {} }) === "unknown");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
