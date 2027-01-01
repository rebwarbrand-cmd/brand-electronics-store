// Post-build: pins the theme-bootstrap inline script into the CSP with a hash
// computed from the EXACT bytes vite emitted — line endings and all. Runs as
// part of `npm run build` so the hash can never drift from the served file.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("dist/index.html", "utf8");
const match = html.match(/<script>([\s\S]*?)<\/script>/);
if (!match) {
  console.warn("csp-hash: no inline script found in dist/index.html — nothing to pin");
  process.exit(0);
}

// The HTML parser normalizes CRLF/CR to LF before the CSP hash is computed,
// so hashing raw file bytes mismatches on Windows checkouts (CRLF) — the exact
// bug that blocked the theme bootstrap on the first deployment.
const normalized = match[1].replace(/\r\n/g, "\n").replace(/\r/g, "\n");
const digest = createHash("sha256").update(normalized, "utf8").digest("base64");
const token = `'sha256-${digest}'`;

const headersPath = "dist/_headers";
let headers = readFileSync(headersPath, "utf8");
const scriptSrcRe = /script-src 'self'(?: 'sha256-[^']+')?/;
if (!scriptSrcRe.test(headers)) {
  console.error("csp-hash: script-src directive not found in dist/_headers");
  process.exit(1);
}
headers = headers.replace(scriptSrcRe, `script-src 'self' ${token}`);
writeFileSync(headersPath, headers);
console.log(`csp-hash: pinned inline script as sha256-${digest}`);
