import { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { tick } from "@/lib/haptics";
import { userToken } from "@/lib/shop/identity";
import { langNow, useI18n } from "@/lib/shop/i18n";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

type Msg = { role: "user" | "assistant"; text: string };

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

async function callAi(payload: Record<string, unknown>): Promise<{ text?: string; error?: string }> {
  try {
    const token = await userToken().catch(() => null);
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token ?? SUPABASE_KEY}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.error ?? `http_${res.status}` };
    return { text: data.text };
  } catch {
    return { error: "network" };
  }
}

/**
 * The product-page AI expert: an auto-written smart blurb in the shopper's
 * language (server-cached per product) plus a chat that answers only from
 * this product's real data. Fails soft — a broken AI never breaks the page.
 */
export function ProductAi({ productId }: { productId: string }) {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  const [blurb, setBlurb] = useState<string | null>(null);
  const [blurbFailed, setBlurbFailed] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    callAi({ mode: "product", action: "describe", product: productId, lang: langNow() }).then((r) => {
      if (!alive.current) return;
      if (r.text) setBlurb(r.text);
      else setBlurbFailed(true);
    });
    return () => {
      alive.current = false;
    };
  }, [productId]);

  const ask = async (preset?: string) => {
    const prompt = (preset ?? input).trim();
    if (!prompt || busy) return;
    tick();
    const next: Msg[] = [...messages, { role: "user", text: prompt }];
    setMessages(next);
    setInput("");
    setBusy(true);
    const r = await callAi({ mode: "product", product: productId, lang: langNow(), messages: next.slice(-8) });
    setMessages((m) => [...m, { role: "assistant", text: r.text ?? t("assistant.error") }]);
    setBusy(false);
  };

  const suggestions = [t("productai.suggest1"), t("productai.suggest2"), t("productai.suggest3")];

  return (
    <View className="overflow-hidden rounded-card border border-border bg-card">
      {/* header — the indigo sparkles chip ties it to the assistant brand */}
      <View className="flex-row items-center gap-item px-inset pt-inset">
        <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: "#5b6ee1" }}>
          <Icon name="sparkles" size={18} color="#fff" />
        </View>
        <View className="flex-1">
          <T w="d" className="text-[16px] leading-[24px]">
            {t("productai.title")}
          </T>
          <T className="text-[12px] leading-[18px] text-muted-foreground">{t("productai.subtitle")}</T>
        </View>
      </View>

      {/* smart blurb — shimmer lines while the first generation lands */}
      {!blurbFailed ? (
        <View className="px-inset pt-item">
          {blurb ? (
            <T className="text-[14px] leading-[23px]">{blurb}</T>
          ) : (
            <View className="gap-2 py-1">
              {[92, 78, 60].map((w) => (
                <View key={w} className="h-3 animate-pulse rounded-full bg-secondary" style={{ width: `${w}%` }} />
              ))}
              <T className="pt-1 text-[12px] text-muted-foreground">{t("productai.writing")}</T>
            </View>
          )}
        </View>
      ) : null}

      {/* suggestion chips — only before the first question */}
      {!messages.length ? (
        <View className="flex-row flex-wrap gap-2 px-inset pt-item">
          {suggestions.map((s) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              onPress={() => ask(s)}
              className="rounded-full border border-border bg-secondary px-3 py-1.5 active:opacity-70"
            >
              <T className="text-[12px] text-muted-foreground">{s}</T>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* chat bubbles */}
      {messages.length ? (
        <View className="gap-item px-inset pt-item">
          {messages.map((m, ix) => (
            <View key={ix} style={{ alignSelf: m.role === "user" ? (isRtl ? "flex-start" : "flex-end") : isRtl ? "flex-end" : "flex-start", maxWidth: "88%" }}>
              <View
                className={`rounded-2xl px-3.5 py-2 ${m.role === "user" ? "bg-secondary" : ""}`}
                style={m.role === "assistant" ? { backgroundColor: "#5b6ee1" } : undefined}
              >
                <T className={`text-[13px] leading-[20px] ${m.role === "assistant" ? "text-white" : ""}`}>{m.text}</T>
              </View>
            </View>
          ))}
          {busy ? (
            <View style={{ alignSelf: isRtl ? "flex-end" : "flex-start" }} className="rounded-2xl bg-secondary px-3.5 py-2">
              <T className="text-[12px] text-muted-foreground">{t("assistant.thinking")}</T>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* input row */}
      <View className="flex-row items-center gap-2 px-inset py-inset">
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={t("productai.placeholder")}
          placeholderTextColor={c.mutedForeground}
          onSubmitEditing={() => ask()}
          returnKeyType="send"
          className="h-10 flex-1 rounded-full bg-secondary px-4 text-[13px] text-foreground"
          style={{ textAlign: isRtl ? "right" : "left" }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("assistant.send")}
          onPress={() => ask()}
          disabled={!input.trim() || busy}
          className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          style={{ backgroundColor: input.trim() && !busy ? "#5b6ee1" : c.secondary, transform: [{ scaleX: isRtl ? -1 : 1 }] }}
        >
          <Icon name="paperplane" size={16} color={input.trim() && !busy ? "#fff" : c.mutedForeground} />
        </Pressable>
      </View>
    </View>
  );
}
