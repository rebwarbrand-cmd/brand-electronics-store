import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";

import { Icon } from "@/components/shop/Icon";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { T } from "@/components/shop/T";
import { tick } from "@/lib/haptics";
import { userToken } from "@/lib/shop/identity";
import { langNow, useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

type Msg = { role: "user" | "assistant"; text: string };

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
const INDIGO = "#5b6ee1";

/** The public shopping assistant — answers are grounded in the live catalogue by the edge function. */
export default function AssistantScreen() {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scroll = useRef<any>(null);

  const ask = async (preset?: string) => {
    const prompt = (preset ?? input).trim();
    if (!prompt || busy) return;
    tick();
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
  // Own messages physically right, the assistant physically left — in every language.
  // In RTL flex-start is the right edge; in LTR it is the left one.
  const userSide = isRtl ? "flex-start" : "flex-end";
  const assistantSide = isRtl ? "flex-end" : "flex-start";

  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScreenHeader title={t("assistant.title")} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scroll}
          className="flex-1"
          // Horizontal padding belongs in the content container, never on the ScrollView
          // frame: native iOS resolves a padded RTL scroll frame's content origin
          // inconsistently, which is what shifted this whole chat sideways.
          contentContainerStyle={{ paddingVertical: space.inset, paddingHorizontal: space.margin, gap: space.item }}
          onContentSizeChange={(_w, h) => scroll.current?.scrollTo({ y: h, animated: true })}
        >
          {!messages.length ? (
            <View className="items-center gap-stack py-8">
              {/* Halo ring + solid indigo core — the assistant's face across the app. */}
              <View className="h-24 w-24 items-center justify-center rounded-full" style={{ backgroundColor: INDIGO + "1a" }}>
                <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: INDIGO }}>
                  <Icon name="sparkles" size={30} color="#fff" />
                </View>
              </View>
              <T w="d" className="text-center text-[18px] leading-[30px]">
                {t("assistant.hello")}
              </T>
              <T className="max-w-[300px] text-center text-[13px] leading-[22px] text-muted-foreground">{t("assistant.hint")}</T>
              <View className="mt-2 gap-2 self-stretch">
                {suggestions.map((sug) => (
                  <Pressable
                    key={sug}
                    accessibilityRole="button"
                    onPress={() => ask(sug)}
                    className="min-h-[46px] flex-row items-center rounded-full border bg-card px-inset active:opacity-70"
                    style={{ borderColor: INDIGO + "40" }}
                  >
                    <Icon name="sparkles" size={14} color={INDIGO} />
                    <T w="m" className="ms-2 flex-1 text-[13.5px] leading-[20px] text-foreground">
                      {sug}
                    </T>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {messages.map((m, ix) => (
            // Full-width row with explicit justification — no alignSelf/percentage
            // resolution inside the scrollview, so bubbles cannot drift on native RTL.
            <View key={ix} className="flex-row" style={{ justifyContent: m.role === "user" ? userSide : assistantSide }}>
              <View
                className={`px-4 py-2.5 ${m.role === "user" ? "bg-secondary" : ""}`}
                style={[
                  { borderRadius: 18, maxWidth: "85%" },
                  // The tail corner tightens toward the bubble's own screen edge:
                  // user is always physically right, the assistant physically left.
                  m.role === "user" ? { borderTopRightRadius: 5 } : { backgroundColor: INDIGO, borderTopLeftRadius: 5 },
                ]}
              >
                <T className={`text-[14px] leading-[23px] ${m.role === "assistant" ? "text-white" : "text-foreground"}`}>{m.text}</T>
              </View>
            </View>
          ))}
          {busy ? (
            <View className="flex-row" style={{ justifyContent: assistantSide }}>
              <View style={{ borderRadius: 18, borderTopLeftRadius: 5 }} className="bg-secondary px-4 py-3">
                <T className="text-[13px] text-muted-foreground">{t("assistant.thinking")}</T>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View className="flex-row items-center gap-2 border-t-hairline border-border bg-card px-margin py-3">
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t("assistant.placeholder")}
            placeholderTextColor={c.mutedForeground}
            onSubmitEditing={() => ask()}
            returnKeyType="send"
            className="h-11 flex-1 rounded-full border border-border bg-secondary px-4 text-[14px] text-foreground"
            style={{ textAlign: isRtl ? "right" : "left" }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("assistant.send")}
            onPress={() => ask()}
            disabled={!input.trim() || busy}
            className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
            style={{ backgroundColor: input.trim() && !busy ? INDIGO : c.secondary, transform: [{ scaleX: isRtl ? -1 : 1 }] }}
          >
            <Icon name="paperplane" size={18} color={input.trim() && !busy ? "#fff" : c.mutedForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
