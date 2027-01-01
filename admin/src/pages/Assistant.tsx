import { useEffect, useRef, useState } from "react";

import { supabase } from "../supabase";
import { Icon } from "../icons";
import { Btn, Card, PageTitle } from "../ui";

type Msg = { role: "user" | "assistant"; text: string };

const QUICK: { label: string; prompt: string }[] = [
  { label: "حلّل مبيعاتي", prompt: "حلل مبيعات متجري الآن: ما الذي يعمل جيداً وما الذي يحتاج انتباهي؟ أعطني ٣ توصيات عملية." },
  { label: "اكتب وصف منتج", prompt: "اكتب وصفاً تسويقياً لمنتج: " },
  { label: "صِغ إشعار عرض", prompt: "صِغ عنواناً ونصاً لإشعار عرض نهاية الأسبوع بخصومات حقيقية — جاهز للنسخ المباشر." },
  { label: "اقترح عروضاً", prompt: "اقترح ٣ عروض تسويقية تناسب متجري بناءً على الكتالوج والمبيعات الحالية، مع سبب كل اقتراح." },
];

/** The AI analyst/copywriter — powered by the ai-chat edge function (Gemini, store-grounded). */
export function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Block body matters: scrollIntoView returns a Promise in modern Chromium,
    // and a concise-body effect would hand that Promise to React as its cleanup.
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const ask = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: prompt }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${sessionData.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ mode: "admin", messages: next.slice(-10) }),
      });
      if (res.status === 503) {
        setOffline(true);
        setMessages((m) => [...m, { role: "assistant", text: "المساعد يحتاج خطوة تفعيل واحدة — انظر التعليمات في الأسفل." }]);
      } else if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessages((m) => [...m, { role: "assistant", text: `تعذر الاتصال بالمساعد (${data.error ?? res.status}) — جرّب بعد قليل.` }]);
      } else {
        const data = (await res.json()) as { text?: string };
        setMessages((m) => [...m, { role: "assistant", text: data.text ?? "لم يصلني رد — أعد المحاولة." }]);
      }
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "انقطع الاتصال — تحقق من الإنترنت وأعد المحاولة." }]);
    }
    setBusy(false);
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col lg:h-[calc(100vh-4rem)]">
      <PageTitle title="المساعد الذكي" hint="محلل مبيعاتك وكاتبك التسويقي — يعرف متجرك بيانات حية" />

      {/* chat */}
      <Card className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {!messages.length ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-brand to-brand-deep text-white shadow-lg shadow-brand/30">
                <Icon name="sparkles" size={30} />
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-dim">
                اسألني أي شيء عن متجرك — المبيعات، المنتجات، كتابة الإعلانات والأوصاف. أقرأ بيانات متجرك الحية قبل كل إجابة.
              </p>
            </div>
          ) : null}
          <div className="space-y-3">
            {messages.map((m, ix) => (
              <div key={ix} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed lg:max-w-[70%] ${
                    m.role === "user" ? "bg-elev text-ink" : "bg-brand text-white shadow-md shadow-brand/20"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy ? (
              <div className="flex justify-end">
                <div className="flex items-center gap-1.5 rounded-2xl bg-brand/15 px-4 py-3">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand [animation-delay:300ms]" />
                </div>
              </div>
            ) : null}
            <div ref={bottom} />
          </div>
        </div>

        {/* quick prompts */}
        <div className="flex gap-2 overflow-x-auto border-t border-line px-3 py-2">
          {QUICK.map((q) => (
            <button
              key={q.label}
              onClick={() => (q.prompt.endsWith(": ") ? setInput(q.prompt) : ask(q.prompt))}
              className="shrink-0 rounded-full border border-line bg-elev px-3 py-1.5 text-xs font-bold text-dim transition-colors hover:border-brand hover:text-brand"
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* input */}
        <form
          className="flex items-center gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك أو طلبك…"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-page px-4 text-sm outline-none transition-colors focus:border-brand"
          />
          <Btn kind="primary" icon="send" type="submit" className="h-11 w-11 shrink-0 !px-0" disabled={!input.trim() || busy}>
            {""}
          </Btn>
        </form>
      </Card>

      {offline ? (
        <Card className="mt-3 border-warn/40 bg-warn/5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-warn">
            <Icon name="warning" size={16} /> التفعيل مطلوب — خطوة واحدة مجانية
          </h3>
          <ol className="list-decimal space-y-1 ps-5 text-xs leading-relaxed text-dim">
            <li>
              افتح <span dir="ltr" className="font-bold text-ink">aistudio.google.com</span> وسجّل بحساب Google ثم اضغط "Get API key" — مجاني تماماً
            </li>
            <li>
              نفّذ في الطرفية داخل مجلد المشروع: <code dir="ltr" className="rounded bg-elev px-1.5 py-0.5 font-bold text-ink">npx supabase secrets set GEMINI_API_KEY=مفتاحك</code>
            </li>
            <li>
              ثم: <code dir="ltr" className="rounded bg-elev px-1.5 py-0.5 font-bold text-ink">npx supabase functions deploy ai-chat</code>
            </li>
            <li>حدّث هذه الصفحة — يعمل المساعد فوراً، ومعه مساعد التسوق داخل التطبيق</li>
          </ol>
        </Card>
      ) : null}
    </div>
  );
}
