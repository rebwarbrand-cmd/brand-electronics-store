// AI assistant for Brand Electronic — one edge function, two faces:
//   mode "admin":   the owner's analyst/copywriter — answers with live store data
//   mode "shopper": the public shopping assistant inside the app — catalogue-grounded
//
// Dormant until GEMINI_API_KEY is set (free at aistudio.google.com):
//   supabase secrets set GEMINI_API_KEY=…
//
// gemini-3.1-flash-lite: current stable lite model — fast, strong Arabic, free tier.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
};

const GEMINI_MODEL = "gemini-3.1-flash-lite";

function db(path: string): Promise<Response> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key!, Authorization: `Bearer ${key}` } });
}

/** The live catalogue in compact Arabic lines — the grounding truth for both modes. */
async function catalogueContext(): Promise<string> {
  const res = await db("products?select=id,name,brand,category,price,old_price,stock,summary&order=sort&limit=120");
  if (!res.ok) return "";
  const rows = await res.json();
  return rows
    .map((p: Record<string, unknown>) => {
      const stock = p.stock == null ? "متوفر" : (p.stock as number) > 0 ? `متوفر (${p.stock} قطعة)` : "نفدت الكمية";
      const price = `${p.price} د.ع`;
      const old = p.old_price ? ` (كان ${p.old_price} د.ع)` : "";
      return `- ${p.name} | ${p.brand} | ${price}${old} | ${stock}${p.summary ? ` | ${String(p.summary).slice(0, 120)}` : ""}`;
    })
    .join("\n");
}

/** Fresh numbers for the owner: today, week, status mix, top sellers. */
async function adminContext(): Promise<string> {
  const [orders, products] = await Promise.all([
    db("orders?select=amount,status,items,created_at,customer&order=created_at.desc&limit=100"),
    db("products?select=id,name,stock&order=sort&limit=120"),
  ]);
  if (!orders.ok) return "";
  const rows = await orders.json();
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  const week = new Date(Date.now() - 7 * 864e5);
  const live = rows.filter((o: { status: string }) => o.status !== "cancelled" && o.status !== "returned");
  const revenue = live.reduce((s: number, o: { amount: number }) => s + o.amount, 0);
  const today = rows.filter((o: { created_at: string }) => new Date(o.created_at) >= day);
  const weekRows = rows.filter((o: { created_at: string }) => new Date(o.created_at) >= week);
  const byStatus: Record<string, number> = {};
  rows.forEach((o: { status: string }) => (byStatus[o.status] = (byStatus[o.status] ?? 0) + 1));
  const low = products.ok
    ? (await products.json()).filter((p: { stock: number | null }) => p.stock != null && p.stock <= 5)
    : [];
  return [
    `إجمالي الطلبات: ${rows.length} — الإيرادات (غير الملغاة): ${revenue} د.ع`,
    `اليوم: ${today.length} طلب — آخر ٧ أيام: ${weekRows.length} طلب`,
    `حسب الحالة: ${Object.entries(byStatus).map(([s, n]) => `${s}:${n}`).join("، ") || "لا طلبات"}`,
    `مخزون منخفض: ${low.map((p: { name: string; stock: number }) => `${p.name} (${p.stock})`).join("، ") || "لا شيء"}`,
    `أحدث ٥ طلبات: ${rows.slice(0, 5).map((o: { amount: number; status: string; customer: { name?: string } }) => `${o.customer?.name ?? "زبون"} ${o.amount} د.ع (${o.status})`).join(" — ") || "لا شيء"}`,
  ].join("\n");
}

// Output language per the app's UI language — product names/prices stay verbatim.
// The mirror rule below covers older app builds that pass no lang.
const OUTPUT_LANG: Record<string, string> = {
  ar: "أجب بالعربية بلهجة عراقية ودودة ومحترمة.",
  ckb: "أجب بالكردية السورانية بالحروف العربية — بأسلوب ودود واضح وبسيط. أسماء المنتجات والموديلات والأسعار تُكتب كما هي في القائمة دون ترجمة.",
  en: "Answer in clear, friendly, simple English. Product names, models and prices are written exactly as in the list — never translate them.",
};

const MIRROR_RULE = "قاعدة اللغة: التزم بلغة الإجابة المحددة أعلاه، إلا إذا كتب المستخدم آخر رسالة له بلغة مختلفة تماماً — حينها أجب بلغة رسالته هو.";

const SHOPPER_SYSTEM = `أنت مساعد تسوق ذكي في متجر "براند إلكترونيك" للأجهزة الكهربائية والإلكترونية في العراق.
أسلوبك ودود ومحترم، مختصر ومفيد.
قواعد صارمة:
- لا تذكر منتجاً أو سعراً غير موجود في قائمة المتجر أدناه أبداً — هذه أهم قاعدة
- إذا سُئلت عن منتج غير موجود، قل بصدق أنه غير متوفر حالياً واقترح الأقرب من القائمة
- الأسعار بالدينار العراقي، والدفع عند الاستلام، والتوصيل متاح
- عند التوصية اذكر سبباً واحداً وجيزاً (سعر/مواصفة/عرض)
- إذا نفد المنتج أخبر الزبون بزر "أعلمني عند التوفر" في صفحة المنتج
- أجب باختصار: سطرين إلى خمسة أسطر، ولا تستخدم markdown إطلاقاً
- اكتب بجمل طبيعية متصلة — ممنوع استخدام الرمز | أو تقليد تنسيق القائمة أعلاه

كتالوج المتجر الحالي:
`;

const ADMIN_SYSTEM = `أنت المساعد الإداري الذكي لمالك متجر "براند إلكترونيك" العراقي.
مهامك: تحليل المبيعات، كتابة أوصاف منتجات تسويقية، صياغة نصوص إشعارات جذابة، اقتراح عروض، وإجابة أسئلة المالك عن متجره.
أسلوبك مهني ومباشر.
قواعد:
- استخدم أرقام المتجر الحقيقية أدناه في إجاباتك، ولا تختلق أرقاماً أبداً
- عند كتابة وصف منتج: فقرة تسويقية قصيرة مشوقة + 3-4 نقاط مواصفات
- عند صياغة إشعار: عنوان قصير جذاب + نص لا يتجاوز 170 حرفاً
- كن مباشراً وعملياً — المالك مشغول

بيانات المتجر الحية الآن:
`;

type ChatMessage = { role: "user" | "model"; parts: { text: string }[] };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: cors });

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return Response.json({ error: "ai_not_configured" }, { status: 503, headers: cors });

  let body: { mode?: string; lang?: string; messages?: { role: string; text: string }[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
  }
  const mode = body.mode === "admin" ? "admin" : "shopper";
  const lang = body.lang === "ckb" || body.lang === "en" ? body.lang : "ar";
  const messages = (body.messages ?? []).slice(-12).filter((m) => typeof m.text === "string" && m.text.length < 4000);
  if (!messages.length) return Response.json({ error: "empty" }, { status: 400, headers: cors });

  try {
    // Grounding: shopper gets the catalogue, admin gets catalogue + live numbers.
    const catalogue = await catalogueContext();
    // The language directive goes last — the closest instruction to the user turn
    // is the one multilingual models follow most reliably.
    const langDirective = `\n\nلغة الإجابة: ${OUTPUT_LANG[lang]}\n${MIRROR_RULE}`;
    const system =
      mode === "admin"
        ? ADMIN_SYSTEM + (await adminContext()) + "\n\nالكتالوج:\n" + catalogue + langDirective
        : SHOPPER_SYSTEM + catalogue + langDirective;

    const geminiMessages: ChatMessage[] = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: geminiMessages,
        generationConfig: { temperature: mode === "admin" ? 0.7 : 0.4, maxOutputTokens: 700 },
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      return Response.json({ error: `gemini_${res.status}`, detail: detail.slice(0, 200) }, { status: 502, headers: cors });
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) return Response.json({ error: "empty_reply" }, { status: 502, headers: cors });
    return Response.json({ text }, { headers: cors });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "error" }, { status: 502, headers: cors });
  }
});
