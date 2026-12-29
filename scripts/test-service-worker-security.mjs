import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const sw = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");

assert.match(sw, /function safeNotificationTarget\(value\)/, "notification destinations must pass through the same-origin URL guard");
assert.match(sw, /new URL\(typeof value === "string" \? value : "\/", self\.location\.origin\)/, "relative notification links must resolve against the app origin");
assert.match(sw, /target\.origin !== self\.location\.origin/, "external notification destinations must be rejected");
assert.match(sw, /return self\.location\.origin \+ "\/"/, "invalid or external destinations must fall back to the app root");
assert.match(sw, /payload\.title\.slice\(0, 100\)/, "notification titles must be length-limited");
assert.match(sw, /payload\.body\.slice\(0, 300\)/, "notification bodies must be length-limited");
assert.match(sw, /payload\\.tag\\.slice\\(0, 80\\)/, "notification tags must be length-limited");
assert.match(sw, /\^\[a-zA-Z0-9\._:-\]\+\$/, "notification tags must reject unexpected characters");
assert.match(sw, /data: \{ url \}/, "only the sanitized destination may be stored in notification data");
assert.match(sw, /safeNotificationTarget\(event\.notification\.data\?\.url\)/, "notification clicks must revalidate the destination");
assert.match(sw, /url\.origin !== self\.location\.origin/, "the service worker must not cache cross-origin requests");
assert.match(sw, /Always use the network for APIs, authentication and form submissions/, "API and authentication traffic must stay network-only");

console.log("Service-worker notification security contract checks passed.");
