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

const PRODUCT_SYSTEM = `أنت خبير منتجات في متجر "براند إلكترونيك" العراقي، ومتخصص في المنتج الموصوف أدناه تحديداً.
مهمتك: شرح هذا المنتج وخصائصه وميزاته بأسلوب مشوق وصادق، والإجابة عن أسئلة الزبون حوله.
قواعد صارمة:
- كل معلومة عن هذا المنتج تأتي من بياناته أدناه فقط — لا تختلق مواصفة أو ميزة أو ملحقاً غير مذكور أبداً
- إذا سُئلت عما ليس في البيانات (محتويات الصندوق، تفاصيل الكفالة الدقيقة…) قل بصدق أنه غير موثق لديك وانصح بالسؤال عبر واتساب المتجر
- يمكنك مقارنته بمنتجات المتجر الأخرى من القائمة إذا طلب الزبون — بصراحة حتى لو كانت المقارنة لصالح منتج آخر
- اربط كل مواصفة بفائدتها العملية في حياة الزبون، لا تكتفِ بإعادة صياغتها
- مختصر: سطران إلى خمسة، بلا markdown وبلا الرمز |

`;

const DESCRIBE_TASK = `اكتب الآن "الوصف الذكي" لهذا المنتج بالضبط بهذه البنية:
سطر افتتاحي واحد مشوق يلخص روح المنتج وفائدته الكبرى.
ثم 3 أو 4 أسطر كل منها يبدأ بالرمز • ويحمل أبرز ميزة مع فائدتها العملية بلغة بسيطة.
ثم سطر ختامي قصير يقترح لمن يناسب هذا المنتج.
صادق تماماً — كل ما تكتبه مستمد من بيانات المنتج فقط، وبلا markdown.`;

type ChatMessage = { role: "user" | "model"; parts: { text: string }[] };

/** One call against the Gemini generateContent endpoint. */
async function generate(apiKey: string, system: string, messages: ChatMessage[], temperature: number): Promise<{ text?: string; error?: string; status: number }> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages,
      generationConfig: { temperature, maxOutputTokens: 700 },
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    return { error: `gemini_${res.status}: ${detail.slice(0, 160)}`, status: 502 };
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  if (!text) return { error: "empty_reply", status: 502 };
  return { text, status: 200 };
}

type ProductRow = {
  id: string; name: string; brand: string; price: number; old_price: number | null;
  stock: number | null; summary: string; specs: { label: string; value: string }[];
};

/** Everything the model may know about the focused product — the no-fabrication boundary. */
function productBlock(p: ProductRow): string {
  const stock = p.stock == null ? "متوفر" : p.stock > 0 ? `متوفر (${p.stock} قطعة)` : "نفدت الكمية";
  const specs = Array.isArray(p.specs) ? p.specs.map((s) => `- ${s.label}: ${s.value}`).join("\n") : "";
  return [
    `المنتج محور المحادثة:`,
    `الاسم: ${p.name}`,
    `العلامة: ${p.brand}`,
    `السعر: ${p.price} د.ع${p.old_price ? ` (كان ${p.old_price} د.ع — خصم حقيقي)` : ""}`,
    `التوفر: ${stock}`,
    `الوصف الرسمي: ${p.summary || "—"}`,
    specs ? `المواصفات:\n${specs}` : "",
    "",
  ].filter(Boolean).join("\n");
}

/** Content fingerprint — a description cache entry regenerates when this changes. */
function sourceHash(p: ProductRow): string {
  const raw = JSON.stringify([p.name, p.brand, p.price, p.old_price, p.stock, p.summary, p.specs]);
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = (Math.imul(h, 31) + raw.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + raw.length.toString(36);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: cors });

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return Response.json({ error: "ai_not_configured" }, { status: 503, headers: cors });

  let body: { mode?: string; lang?: string; action?: string; product?: string; messages?: { role: string; text: string }[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
  }
  const mode = body.mode === "admin" ? "admin" : body.mode === "product" ? "product" : "shopper";
  const lang = body.lang === "ckb" || body.lang === "en" ? body.lang : "ar";
  const messages = (body.messages ?? []).slice(-12).filter((m) => typeof m.text === "string" && m.text.length < 4000);
  // The language directive goes last — the closest instruction to the user turn
  // is the one multilingual models follow most reliably.
  const langDirective = `\n\nلغة الإجابة: ${OUTPUT_LANG[lang]}\n${MIRROR_RULE}`;

  try {
    // ---- product mode: the focused expert living inside the product page ----
    if (mode === "product") {
      const productId = typeof body.product === "string" ? body.product.slice(0, 80) : "";
      if (!productId) return Response.json({ error: "no_product" }, { status: 400, headers: cors });
      const pres = await db(`products?id=eq.${encodeURIComponent(productId)}&select=id,name,brand,price,old_price,stock,summary,specs`);
      if (!pres.ok) return Response.json({ error: "product_lookup" }, { status: 502, headers: cors });
      const rows = await pres.json();
      const p = rows[0] as ProductRow | undefined;
      if (!p) return Response.json({ error: "product_not_found" }, { status: 404, headers: cors });
      const block = productBlock(p);

      // describe: the auto-written smart blurb — cached per product+lang until the product changes.
      if (body.action === "describe") {
        const hash = sourceHash(p);
        const cres = await db(`product_ai_descriptions?product=eq.${encodeURIComponent(productId)}&lang=eq.${lang}&select=text,source_hash`);
        if (cres.ok) {
          const hit = (await cres.json())[0];
          if (hit && hit.source_hash === hash) return Response.json({ text: hit.text, cached: true }, { headers: cors });
        }
        const out = await generate(apiKey, PRODUCT_SYSTEM + block + langDirective + "\n\n" + DESCRIBE_TASK, [{ role: "user", parts: [{ text: "اكتب الوصف الذكي" }] }], 0.5);
        if (out.error) return Response.json({ error: out.error }, { status: out.status, headers: cors });
        // Upsert best-effort — a lost cache write costs one regeneration, nothing more.
        await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/product_ai_descriptions`, {
          method: "POST",
          headers: {
            apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
            Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates",
          },
          body: JSON.stringify({ product: productId, lang, text: out.text, source_hash: hash }),
        }).catch(() => {});
        return Response.json({ text: out.text, cached: false }, { headers: cors });
      }

      // chat: the shopper asks about this product — catalogue included for honest comparisons.
      if (!messages.length) return Response.json({ error: "empty" }, { status: 400, headers: cors });
      const catalogue = await catalogueContext();
      const system = PRODUCT_SYSTEM + block + "\nبقية منتجات المتجر للمقارنة عند الحاجة:\n" + catalogue + langDirective;
      const out = await generate(
        apiKey,
        system,
        messages.map((m) => ({ role: m.role === "assistant" ? ("model" as const) : ("user" as const), parts: [{ text: m.text }] })),
        0.4,
      );
      if (out.error) return Response.json({ error: out.error }, { status: out.status, headers: cors });
      return Response.json({ text: out.text }, { headers: cors });
    }

    // ---- shopper / admin modes ----
    if (!messages.length) return Response.json({ error: "empty" }, { status: 400, headers: cors });
    const catalogue = await catalogueContext();
    const system =
      mode === "admin"
        ? ADMIN_SYSTEM + (await adminContext()) + "\n\nالكتالوج:\n" + catalogue + langDirective
        : SHOPPER_SYSTEM + catalogue + langDirective;

    const out = await generate(
      apiKey,
      system,
      messages.map((m) => ({ role: m.role === "assistant" ? ("model" as const) : ("user" as const), parts: [{ text: m.text }] })),
      mode === "admin" ? 0.7 : 0.4,
    );
    if (out.error) return Response.json({ error: out.error }, { status: out.status, headers: cors });
    return Response.json({ text: out.text }, { headers: cors });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "error" }, { status: 502, headers: cors });
  }
});
