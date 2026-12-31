import { useEffect, useState } from "react";

import { listBroadcasts, listPushDevices, logBroadcast, toggleOrderAlerts, type PushDevice } from "../api";
import { supabase } from "../supabase";
import { Btn, Card, Field, Input, PageTitle, Select, Spinner, Textarea } from "../ui";

type PushToken = PushDevice;

const ROUTES = [
  { value: "/", label: "الرئيسية" },
  { value: "/offers", label: "العروض" },
  { value: "/reels", label: "الريلزات" },
  { value: "/cart", label: "السلة" },
  { value: "/favorites", label: "المفضلة" },
];

type ExpoMessage = { to: string; sound: "default"; title: string; body: string; data: { route: string } };
type ExpoTicket = { status: "ok" | "error"; details?: { error?: string; expoPushToken?: string } };

/** Expo accepts at most 100 messages per request. */
function chunks<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function Notifications() {
  const [tokens, setTokens] = useState<PushToken[] | null>(null);
  const [err, setErr] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [route, setRoute] = useState("/offers");
  const [sending, setSending] = useState(false);
  const [report, setReport] = useState("");
  const [history, setHistory] = useState<{ id: number; title: string; body: string; sent: number; failed: number; created_at: string }[]>([]);
  const loadHistory = () => listBroadcasts().then(setHistory).catch(() => {});

  const load = () => {
    listPushDevices()
      .then(setTokens)
      .catch((e) => setErr(e.message));
  };
  useEffect(() => {
    load();
    loadHistory();
  }, []);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!tokens) return <Spinner />;

  const ios = tokens.filter((t) => t.platform === "ios").length;
  const android = tokens.filter((t) => t.platform === "android").length;

  const send = async () => {
    if (!title.trim() || !body.trim() || sending) return;
    setSending(true);
    setReport("");
    try {
      const messages: ExpoMessage[] = tokens.map((t) => ({
        to: t.token,
        sound: "default",
        title: title.trim(),
        body: body.trim(),
        data: { route },
      }));
      const dead: string[] = [];
      let ok = 0;
      let failed = 0;
      for (const batch of chunks(messages, 100)) {
        const res = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(batch),
        });
        if (!res.ok) throw new Error(`Expo ${res.status}`);
        const receipt = (await res.json()) as { data: ExpoTicket[] };
        receipt.data.forEach((ticket, i) => {
          if (ticket.status === "ok") ok += 1;
          else {
            failed += 1;
            // A token the store uninstalled is noise forever — prune it from the audience.
            if (ticket.details?.error === "DeviceNotRegistered") dead.push(batch[i].to);
          }
        });
      }
      for (const token of dead) await supabase.from("push_tokens").delete().eq("token", token);
      logBroadcast({ title: title.trim(), body: body.trim(), route, sent: ok, failed }).then(() => loadHistory()).catch(() => {});
      setReport(`وصل الإشعار إلى ${ok} جهاز${failed ? ` · تعذر على ${failed}` : ""}${dead.length ? ` · حُذف ${dead.length} جهاز لم يعد مثبتاً` : ""}`);
      load();
    } catch (e) {
      setReport(e instanceof Error ? e.message : "تعذر الإرسال");
    }
    setSending(false);
  };

  return (
    <>
      <PageTitle title="الإشعارات" hint="أرسل عرضاً أو خبراً يصل هواتف الزبائن مباشرة" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Card className="text-center">
          <p className="text-xs text-dim">الأجهزة المسجلة</p>
          <p className="mt-2 text-xl font-extrabold text-neon">{tokens.length}</p>
        </Card>
        <Card className="text-center">
          <p className="text-xs text-dim">آيفون</p>
          <p className="mt-2 text-xl font-extrabold">{ios}</p>
        </Card>
        <Card className="text-center">
          <p className="text-xs text-dim">أندرويد</p>
          <p className="mt-2 text-xl font-extrabold">{android}</p>
        </Card>
      </div>

      <Card className="mt-6 space-y-4">
        <Field label="عنوان الإشعار">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عروض نهاية الأسبوع وصلت!" maxLength={80} />
        </Field>
        <Field label="نص الإشعار">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="خصومات تصل إلى 40% على الشاشات — زورونا في المعرض أو اطلبوا من التطبيق" maxLength={178} />
        </Field>
        <Field label="أين يفتح التطبيق عند الضغط على الإشعار؟">
          <Select value={route} onChange={(e) => setRoute(e.target.value)}>
            {ROUTES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-center gap-4 pt-2">
          <Btn icon="bell" onClick={send} disabled={!title.trim() || !body.trim() || sending || !tokens.length} kind="neon">
            {sending ? "يُرسل…" : `إرسال إلى ${tokens.length} جهاز`}
          </Btn>
          {report ? <p className="text-sm font-bold text-neon">{report}</p> : null}
        </div>
        {!tokens.length ? (
          <p className="rounded-xl bg-elev p-3 text-sm text-dim">
            لا أجهزة مسجلة بعد — تظهر الأجهزة هنا بعد أن يفتح الزبائن النسخة الجديدة من التطبيق ويوافقون على الإشعارات.
          </p>
        ) : null}
      </Card>

      {/* ── instant new-order alerts: the owner's devices hear every order the moment it lands ── */}
      <Card className="mt-6">
        <h2 className="mb-1 text-base font-extrabold">تنبيه الطلبات الجديدة الفوري</h2>
        <p className="mb-4 text-sm text-dim">
          فعّل أجهزتك هنا — يصلها إشعار لحظي بكل طلب جديد فور وصوله، بلا حاجة لفتح اللوحة. الجهاز يظهر بعد فتح التطبيق والموافقة على الإشعارات.
        </p>
        <div className="space-y-2">
          {tokens.map((t) => (
            <label key={t.token} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-elev/60 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold" dir="ltr">
                  {t.token.slice(0, 34)}…
                </p>
                <p className="text-xs text-dim">
                  {t.platform === "ios" ? "آيفون" : t.platform === "android" ? "أندرويد" : "ويب"} · آخر نشاط {new Date(t.last_seen).toLocaleDateString("ar-IQ")}
                </p>
              </div>
              <input
                type="checkbox"
                checked={t.order_alerts}
                onChange={(e) => {
                  const on = e.target.checked;
                  setTokens((prev) => prev?.map((x) => (x.token === t.token ? { ...x, order_alerts: on } : x)) ?? prev);
                  toggleOrderAlerts(t.token, on).catch(() => {
                    setTokens((prev) => prev?.map((x) => (x.token === t.token ? { ...x, order_alerts: !on } : x)) ?? prev);
                  });
                }}
                className="h-5 w-5 shrink-0 accent-neon"
              />
            </label>
          ))}
          {!tokens.length ? <p className="text-sm text-dim">لا أجهزة بعد — افتح التطبيق على هاتفك ووافق على الإشعارات أولاً.</p> : null}
        </div>
      </Card>

      {/* ── broadcast history — what went out and how many devices it reached ── */}
      {history.length ? (
        <Card className="mt-6">
          <h2 className="mb-4 text-base font-extrabold">سجل الإشعارات المرسلة</h2>
          <div className="space-y-2">
            {history.map((row) => (
              <div key={row.id} className="rounded-xl bg-elev/60 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-bold">{row.title}</p>
                  <span className="shrink-0 text-[11px] text-dim">{new Date(row.created_at).toLocaleDateString("ar-IQ")}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-dim">{row.body}</p>
                <p className="mt-1 text-[11px] font-bold text-neon">
                  وصل {row.sent} جهاز{row.failed ? ` · تعذر على ${row.failed}` : ""}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </>
  );
}
