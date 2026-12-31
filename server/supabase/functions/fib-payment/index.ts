// FIB (First Iraqi Bank) online payments — create and check.
// Ready end-to-end; dormant until the merchant credentials land as secrets:
//   supabase secrets set FIB_CLIENT_ID=… FIB_CLIENT_SECRET=… FIB_BASE_URL=https://fib.stage.fib.iq
// (FIB_BASE_URL becomes https://fib.prod.fib.iq when the shop goes live.)
//
// Flow: the app places the order first (payment method fib, status pending), then calls here
// with {action:"create", order}. The buyer scans the QR or taps the app link in the FIB app;
// FIB calls fib-callback when the status flips, which marks the order paid. The buyer can also
// pull a fresh status with {action:"status", order} — same answer FIB would give the callback.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
};

function base(): string {
  return (Deno.env.get("FIB_BASE_URL") ?? "https://fib.stage.fib.iq").replace(/\/$/, "");
}

let cachedToken: { token: string; expires: number } | undefined;

/** OAuth2 client-credentials token, cached for its short lifetime. */
async function fibToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expires) return cachedToken.token;
  const id = Deno.env.get("FIB_CLIENT_ID");
  const secret = Deno.env.get("FIB_CLIENT_SECRET");
  if (!id || !secret) throw new Error("fib_not_configured");
  const res = await fetch(`${base()}/auth/realms/fib-online-shop/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  });
  if (!res.ok) throw new Error(`fib_auth_${res.status}`);
  const data = await res.json();
  cachedToken = { token: data.access_token, expires: Date.now() + (data.expires_in - 10) * 1000 };
  return cachedToken.token;
}

/** Service-role read/write of the order — the callback and buyer both trust this server's word. */
async function supabaseFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
  });
}

type OrderRow = {
  id: number;
  amount: number;
  currency: string;
  payment: { method: string; status: string; fibId?: string; validUntil?: string };
};

async function getOrder(id: number): Promise<OrderRow | null> {
  const res = await supabaseFetch(`orders?id=eq.${id}&select=id,amount,currency,payment`);
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

async function patchPayment(id: number, payment: unknown): Promise<void> {
  await supabaseFetch(`orders?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ payment }) });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: cors });

  let body: { action?: string; order?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
  }
  const orderId = Number(body.order);
  if (!body.action || !Number.isInteger(orderId) || orderId < 1) {
    return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
  }

  try {
    const order = await getOrder(orderId);
    if (!order) return Response.json({ error: "unknown_order" }, { status: 404, headers: cors });
    if (order.payment?.method !== "fib") return Response.json({ error: "not_a_fib_order" }, { status: 409, headers: cors });
    if (order.payment?.status === "paid") return Response.json({ status: "paid" }, { headers: cors });

    if (body.action === "create") {
      // Reuse the live payment when one is already open — double-taps must not spawn duplicates.
      if (order.payment?.fibId && order.payment?.validUntil && new Date(order.payment.validUntil) > new Date()) {
        const existing = await checkFib(order.payment.fibId);
        if (existing && existing.status !== "CANCELLED" && existing.status !== "DECLINED") {
          return Response.json(existing, { headers: cors });
        }
      }
      const token = await fibToken();
      const callbackUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/fib-callback`;
      const res = await fetch(`${base()}/protected/v1/payments`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          monetaryValue: { amount: String(order.amount), currency: order.currency || "IQD" },
          statusCallbackUrl: callbackUrl,
          description: `Brand Electronic #${order.id}`.slice(0, 50),
        }),
      });
      if (!res.ok && res.status !== 202) throw new Error(`fib_create_${res.status}`);
      const created = await res.json();
      await patchPayment(order.id, {
        ...order.payment,
        status: "pending",
        fibId: created.paymentId,
        validUntil: created.validUntil,
      });
      return Response.json(
        {
          paymentId: created.paymentId,
          qrCode: created.qrCode,
          readableCode: created.readableCode,
          appLink: created.businessAppLink ?? created.corporateAppLink ?? null,
          validUntil: created.validUntil,
        },
        { headers: cors },
      );
    }

    if (body.action === "status") {
      if (!order.payment?.fibId) return Response.json({ status: order.payment?.status ?? "pending" }, { headers: cors });
      const checked = await checkFib(order.payment.fibId);
      if (!checked) return Response.json({ error: "fib_unreachable" }, { status: 502, headers: cors });
      // The poller learns the same truth the callback would bring — fold it into the order.
      if (checked.status === "PAID" && order.payment.status !== "paid") {
        await patchPayment(order.id, { ...order.payment, status: "paid" });
      }
      return Response.json({ status: checked.status?.toLowerCase() ?? "pending" }, { headers: cors });
    }

    return Response.json({ error: "unknown_action" }, { status: 400, headers: cors });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message === "fib_not_configured" ? 503 : 502;
    return Response.json({ error: message }, { status, headers: cors });
  }
});

async function checkFib(paymentId: string): Promise<{ status?: string } | null> {
  try {
    const token = await fibToken();
    const res = await fetch(`${base()}/protected/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return { status: data.status, ...pickCheckoutShape(data) };
  } catch {
    return null;
  }
}

/** Re-checking a live payment returns the scan/pay artifacts too, when FIB includes them. */
function pickCheckoutShape(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of ["paymentId", "qrCode", "readableCode", "validUntil"]) if (data[k]) out[k] = data[k];
  const link = (data.businessAppLink ?? data.corporateAppLink) as string | undefined;
  if (link) out.appLink = link;
  return out;
}
