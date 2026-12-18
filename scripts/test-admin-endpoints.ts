// Dev-only: mint superadmin token + test admin collection endpoints
import crypto from "crypto";

const SECRET = process.env.JWT_SECRET || "dev-only-ephemeral-secret-change-me";
const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
const payload = Buffer.from(JSON.stringify({
  type: "superadmin", id: "test-admin-0001", username: "owner", iat: Date.now(),
})).toString("base64url");
const sig = crypto.createHmac("sha256", SECRET).update(`${header}.${payload}`).digest("base64url");
const token = `${header}.${payload}.${sig}`;

const BASE = "http://localhost:3000";
const endpoints = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      "/api/platform/bug-hunters",
      "/api/platform/seo-agents",
      "/api/platform/action-center",
      "/api/platform/vitals",
    ];

for (const ep of endpoints) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${BASE}${ep}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const ms = Date.now() - t0;
    const text = await res.text();
    let summary = text.slice(0, 300);
    try {
      const j = JSON.parse(text);
      if (j?.success === false) summary = `success:false error=${j.error}`;
      else summary = JSON.stringify(j).slice(0, 400);
    } catch { /* raw text */ }
    console.log(`${res.status} ${ms}ms ${ep}\n  → ${summary}\n`);
  } catch (e) {
    console.log(`FAIL ${ep}: ${e instanceof Error ? e.message : e}\n`);
  }
}
