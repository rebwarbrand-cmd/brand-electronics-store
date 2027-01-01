import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";

import { Icon } from "@/components/shop/Icon";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { T } from "@/components/shop/T";
import { userToken } from "@/lib/shop/identity";
import { langNow, useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

type Msg = { role: "user" | "assistant"; text: string };

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** The public shopping assistant — answers are grounded in the live catalogue by the edge function. */
export default function AssistantScreen() {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scroll = useRef<any>(null);

  const ask = async () => {
    const prompt = input.trim();
    if (!prompt || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: prompt }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const token = await userToken().catch(() => null);
      const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token ?? SUPABASE_KEY}`,
        },
        body: JSON.stringify({ mode: "shopper", lang: langNow(), messages: next.slice(-10) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessages((m) => [...m, { role: "assistant", text: data.error === "ai_not_configured" ? t("assistant.offline") : t("assistant.error") }]);
      } else {
        const data = (await res.json()) as { text?: string };
        setMessages((m) => [...m, { role: "assistant", text: data.text ?? t("assistant.error") }]);
      }
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: t("assistant.error") }]);
    }
    setBusy(false);
  };

  const suggestions = [t("assistant.suggest1"), t("assistant.suggest2"), t("assistant.suggest3")];

  return (
    <View className="flex-1 bg-background" {...rtl}>
      <ScreenHeader title={t("assistant.title")} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scroll}
          className="flex-1 px-margin"
          contentContainerStyle={{ paddingVertical: space.inset, gap: space.item }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        >
          {!messages.length ? (
            <View className="items-center gap-stack py-10">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-brand/15">
                <Icon name="sparkles" size={30} color="#7c8cf8" />
              </View>
              <T w="d" className="text-center text-[17px]">
                {t("assistant.hello")}
              </T>
              <T className="text-center text-[13px] leading-6 text-muted">{t("assistant.hint")}</T>
              <View className="mt-2 gap-2 self-stretch">
                {suggestions.map((sug) => (
                  <Pressable
                    key={sug}
                    accessibilityRole="button"
                    onPress={() => {
                      setInput(sug);
                    }}
                    className="rounded-card border border-border bg-card px-inset py-3 active:opacity-70"
                  >
                    <T className="text-[13px] text-muted">{sug}</T>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {messages.map((m, ix) => (
            <View key={ix} style={{ alignSelf: m.role === "user" ? (isRtl ? "flex-start" : "flex-end") : isRtl ? "flex-end" : "flex-start", maxWidth: "85%" }}>
              <View className={`rounded-2xl px-4 py-2.5 ${m.role === "user" ? "bg-secondary" : "bg-brand"}`} style={m.role === "assistant" ? { backgroundColor: "#5b6ee1" } : undefined}>
                <T className={`text-[14px] leading-6 ${m.role === "assistant" ? "text-white" : ""}`}>{m.text}</T>
              </View>
            </View>
          ))}
          {busy ? (
            <View style={{ alignSelf: isRtl ? "flex-end" : "flex-start" }} className="rounded-2xl bg-secondary px-4 py-3">
              <T className="text-[13px] text-muted">{t("assistant.thinking")}</T>
            </View>
          ) : null}
        </ScrollView>

        <View className="flex-row items-center gap-2 border-t border-border/60 bg-background px-margin py-3">
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t("assistant.placeholder")}
            placeholderTextColor={c.mutedForeground}
            onSubmitEditing={ask}
            returnKeyType="send"
            className="h-11 flex-1 rounded-full bg-secondary px-4 text-[14px] text-foreground"
            style={{ textAlign: isRtl ? "right" : "left" }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("assistant.send")}
            onPress={ask}
            disabled={!input.trim() || busy}
            className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
            style={{ backgroundColor: input.trim() && !busy ? "#5b6ee1" : c.secondary, transform: [{ scaleX: isRtl ? -1 : 1 }] }}
          >
            <Icon name="paperplane" size={18} color={input.trim() && !busy ? "#fff" : c.mutedForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
