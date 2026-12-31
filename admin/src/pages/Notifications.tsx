import { useEffect, useState } from "react";

import { supabase } from "../supabase";
import { Btn, Card, Field, Input, PageTitle, Select, Spinner, Textarea } from "../ui";

type PushToken = { token: string; platform: string; lang: string | null; last_seen: string };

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

  const load = () => {
    supabase
      .from("push_tokens")
      .select("token,platform,lang,last_seen")
      .order("last_seen", { ascending: false })
      .then(({ data, error }) => {
        if (error) setErr(error.message);
        else setTokens((data ?? []) as PushToken[]);
      });
  };
  useEffect(load, []);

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
          <Btn onClick={send} disabled={!title.trim() || !body.trim() || sending || !tokens.length} kind="neon">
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
    </>
  );
}
