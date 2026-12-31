// FIB payment-status webhook. FIB POSTs {id, status} here the moment a payment flips.
// The order's payment status follows, and the buyer's app reflects it on the next refresh —
// no polling needed in the common case.
//
// Trust model: the callback carries no signature, so the payment id itself is the proof —
// it is a server-generated secret only FIB and this shop know. The status is never taken at
// face value alone: PAID is confirmed by re-querying FIB before the order is marked paid.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

function base(): string {
  return (Deno.env.get("FIB_BASE_URL") ?? "https://fib.stage.fib.iq").replace(/\/$/, "");
}

async function fibToken(): Promise<string> {
  const id = Deno.env.get("FIB_CLIENT_ID");
  const secret = Deno.env.get("FIB_CLIENT_SECRET");
  if (!id || !secret) throw new Error("fib_not_configured");
  const res = await fetch(`${base()}/auth/realms/fib-online-shop/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  });
  if (!res.ok) throw new Error(`fib_auth_${res.status}`);
  return (await res.json()).access_token;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: cors });

  let payload: { id?: string; status?: string };
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
  }
  if (!payload.id || !payload.status) return Response.json({ error: "bad_request" }, { status: 400, headers: cors });

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = (path: string, init?: RequestInit) =>
    fetch(`${url}/rest/v1/${path}`, {
      ...init,
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
    });

  try {
    // Find the order this payment belongs to.
    const found = await db(`orders?payment->>fibId=eq.${payload.id}&select=id,payment`);
    const rows = await found.json();
    const order = rows[0];
    if (!order) return Response.json({ error: "unknown_payment" }, { status: 404, headers: cors });

    const claimed = payload.status.toUpperCase();
    let verified = claimed;

    // Money moves only on FIB's own confirmation, never on the callback's say-so.
    if (claimed === "PAID") {
      const token = await fibToken();
      const check = await fetch(`${base()}/protected/v1/payments/${payload.id}`, { headers: { Authorization: `Bearer ${token}` } });
      verified = check.ok ? (await check.json()).status?.toUpperCase() ?? "PENDING" : "PENDING";
    }

    const status = verified === "PAID" ? "paid" : verified === "DECLINED" || verified === "CANCELLED" ? "failed" : "pending";
    await db(`orders?id=eq.${order.id}`, {
      method: "PATCH",
      body: JSON.stringify({ payment: { ...order.payment, status } }),
    });
    return Response.json({ ok: true, status }, { headers: cors });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "error" }, { status: 502, headers: cors });
  }
});
