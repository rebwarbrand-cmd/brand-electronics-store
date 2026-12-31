// Minimal App Store Connect API client for the Brand Electronic developer account.
// Signs ES256 JWTs with the Admin team key and enables/queries bundle-id capabilities,
// so portal chores (like turning on Push Notifications) do not need a browser session.
// Usage: node asc-api.mjs <command> — commands: capabilities, enable-push
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const KEY_PATH = "C:/Users/PC/apple-keys/AuthKey_TH35CL82WY.p8";
const KEY_ID = "TH35CL82WY";
const ISSUER = "dad40a4e-b143-4c30-a5cb-af06cb74f2be";
const BUNDLE = "com.brandelectronic.app";
const BASE = "https://api.appstoreconnect.apple.com/v1";

function jwt() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = `${b64({ alg: "ES256", kid: KEY_ID, typ: "JWT" })}.${b64({
    iss: ISSUER,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 600,
    aud: "appstoreconnect-v1",
  })}`;
  const sign = createSign("SHA256");
  sign.update(head);
  const der = sign.sign({ key: readFileSync(KEY_PATH), dsaEncoding: "ieee-p1363" });
  return `${head}.${Buffer.from(der).toString("base64url")}`;
}

async function api(path, init) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${jwt()}`, "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`ASC ${res.status}: ${body.slice(0, 400)}`);
  return body ? JSON.parse(body) : null;
}

async function bundleId() {
  const found = await api(`/bundleIds?filter[identifier]=${BUNDLE}`);
  if (!found.data.length) throw new Error(`bundle id ${BUNDLE} not found`);
  return found.data[0];
}

const [command] = process.argv.slice(2);

if (command === "capabilities") {
  const bundle = await bundleId();
  const caps = await api(`/bundleIds/${bundle.id}/bundleIdCapabilities`);
  console.log(`${BUNDLE} (${bundle.id}):`);
  for (const cap of caps.data) console.log(` - ${cap.attributes.capabilityType}`);
  if (!caps.data.length) console.log(" (no explicit capabilities yet)");
} else if (command === "enable-push") {
  const bundle = await bundleId();
  const caps = await api(`/bundleIds/${bundle.id}/bundleIdCapabilities`);
  if (caps.data.some((c) => c.attributes.capabilityType === "PUSH_NOTIFICATIONS")) {
    console.log("PUSH_NOTIFICATIONS already enabled");
    process.exit(0);
  }
  await api(`/bundleIdCapabilities`, {
    method: "POST",
    body: JSON.stringify({
      data: {
        type: "bundleIdCapabilities",
        attributes: { capabilityType: "PUSH_NOTIFICATIONS", settings: [] },
        relationships: { bundleId: { data: { type: "bundleIds", id: bundle.id } } },
      },
    }),
  });
  console.log("PUSH_NOTIFICATIONS enabled");
} else if (command === "enable-capability") {
  const type = process.argv[3];
  if (!type) { console.error("usage: node asc-api.mjs enable-capability <TYPE>"); process.exit(1); }
  const bundle = await bundleId();
  const caps = await api("/bundleIds/" + bundle.id + "/bundleIdCapabilities");
  if (caps.data.some((c) => c.attributes.capabilityType === type)) {
    console.log(type + " already enabled");
    process.exit(0);
  }
  await api("/bundleIdCapabilities", {
    method: "POST",
    body: JSON.stringify({
      data: {
        type: "bundleIdCapabilities",
        attributes: { capabilityType: type, settings: [] },
        relationships: { bundleId: { data: { type: "bundleIds", id: bundle.id } } },
      },
    }),
  });
  console.log(type + " enabled");
} else if (command === "renew-profile") {
  // Recreates the App Store distribution profile so it picks up newly enabled capabilities,
  // then writes it over the local credentials copy EAS builds sign with.
  const bundle = await bundleId();
  const certs = await api(`/certificates?filter[certificateType]=DISTRIBUTION&limit=5`);
  if (!certs.data.length) throw new Error("no IOS_DISTRIBUTION certificate in the account");
  const cert = certs.data[0];
  const existing = await api(`/profiles?filter[profileType]=IOS_APP_STORE&limit=50`);
  const mine = existing.data.find((p) => p.attributes.name === "Brand Electronic AppStore");
  if (mine) {
    await api(`/profiles/${mine.id}`, { method: "DELETE" });
    console.log(`deleted stale profile ${mine.id}`);
  }
  const created = await api(`/profiles`, {
    method: "POST",
    body: JSON.stringify({
      data: {
        type: "profiles",
        attributes: { name: "Brand Electronic AppStore", profileType: "IOS_APP_STORE" },
        relationships: {
          bundleId: { data: { type: "bundleIds", id: bundle.id } },
          certificates: { data: [{ type: "certificates", id: cert.id }] },
        },
      },
    }),
  });
  const content = created.data.attributes.profileContent;
  const out = "C:/Users/PC/apple-keys/build/Brand_AppStore.mobileprovision";
  const { writeFileSync, mkdirSync } = await import("node:fs");
  mkdirSync("C:/Users/PC/apple-keys/build", { recursive: true });
  writeFileSync(out, Buffer.from(content, "base64"));
  console.log(`profile written to ${out}`);
} else {
  console.error("usage: node asc-api.mjs <capabilities|enable-push|enable-capability TYPE|renew-profile>");
  process.exit(1);
}
