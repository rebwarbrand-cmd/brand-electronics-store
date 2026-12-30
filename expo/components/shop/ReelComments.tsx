import { type ComponentRef, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { useI18n } from "@/lib/shop/i18n";
import type { ReelComment, useReelSocial } from "@/lib/shop/reelSocial";
import { rtl } from "@/lib/shop/rtl";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

type Row = { item: ReelComment; parent?: ReelComment; continues: boolean };

// Keep individual rows virtualized, but always place replies directly after their parent.
function threadRows(items: ReelComment[]): Row[] {
  const replies = new Map<number, ReelComment[]>();
  for (const item of items) {
    if (item.parent === null) continue;
    const group = replies.get(item.parent) ?? [];
    group.push(item);
    replies.set(item.parent, group);
  }
  const rows: Row[] = [];
  for (const root of items) {
    if (root.parent !== null) continue;
    const children = replies.get(root.id) ?? [];
    rows.push({ item: root, continues: children.length > 0 });
    children.forEach((item, index) => rows.push({ item, parent: root, continues: index < children.length - 1 }));
  }
  return rows;
}

function Avatar({ item, small }: { item: ReelComment; small: boolean }) {
  const colors = ["#47659a", "#a84c57", "#826126", "#66529d", "#126c79"];
  const size = small ? 30 : 40;
  return (
    <View className="items-center justify-center rounded-full" style={{
      width: size, height: size, backgroundColor: item.mine ? "#157757" : colors[parseInt(item.author, 16) % colors.length],
    }}>
      {item.mine ? <Icon name="person.fill" size={small ? 16 : 21} color="#fff" /> :
        <T w="b" align="center" className="text-[13px] text-white dark:text-white">{item.author.slice(0, 2).toUpperCase()}</T>}
    </View>
  );
}

export function ReelComments({ social }: { social: ReturnType<typeof useReelSocial> }) {
  const { t, isRtl, lang } = useI18n();
  const { stats, loaded, failed, limit, close, refresh } = social;
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [reply, setReply] = useState<ReelComment>();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList<Row>>(null);
  const rows = useMemo(() => threadRows(stats?.items ?? []), [stats?.items]);
  const name = (item: ReelComment) => item.mine ? t("reel.you") : `${t("acct.guest")} ${item.author.toUpperCase()}`;
  const replyTo = (item: ReelComment) => item.mine ? t("reel.replySelf") : t("reel.replyTo", { name: name(item) });
  const placeholder = t(reply ? "reel.writeReply" : "reel.write");
  const time = (value: string) => {
    const date = new Date(value);
    return date.toDateString() === new Date().toDateString()
      ? date.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
  };
  const send = async () => {
    if (!body.trim() || sending || !loaded) return;
    setSending(true);
    setError("");
    try {
      await social.post(body.trim(), reply?.id ?? null);
      if (!reply) list.current?.scrollToOffset({ offset: 0 });
      setReply(undefined);
      setBody("");
      input.current?.blur();
    } catch (e) {
      setError(e instanceof Error && e.message === "slow_down" ? "reel.wait" : "reel.unavailable");
    } finally {
      setSending(false);
    }
  };
  return (
    <Modal transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 justify-end" style={[rtl, { backgroundColor: "#0006" }]}>
        <Pressable accessibilityLabel={t("reel.close")} accessibilityRole="button" onPress={close} className="flex-1" />
        <View className="rounded-t-[28px] bg-card" style={[readable, { height: "78%", paddingBottom: Math.max(12, insets.bottom) }]}>
          <View className="mt-stack h-[4px] w-[42px] self-center rounded-full bg-border" />
          <View className="flex-row items-center justify-center gap-stack border-b-hairline border-border px-inset py-item">
            <T className="text-[18px] leading-[32px]" w="d">{t("reel.comments")}</T>
            {stats ? <View className="rounded-full bg-secondary px-stack">
              <T w="b" className="text-[13px] text-primary dark:text-neon">{stats.comments}</T>
            </View> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={t("reel.close")} onPress={close} hitSlop={6}
              style={{ position: "absolute", ...(isRtl ? { left: 16 } : { right: 16 }), top: 10 }} className="h-[36px] w-[36px] items-center justify-center rounded-full bg-background">
              <Icon name="xmark" size={18} color={c.foreground} />
            </Pressable>
          </View>
          {failed ? (
            <Pressable accessibilityRole="button" onPress={refresh} className="flex-row items-center justify-center gap-stack p-item">
              <Icon name="arrow.clockwise" color={c.primary} />
              <T className="text-muted-foreground">{t("reel.retry")}</T>
            </Pressable>
          ) : null}
          <FlatList ref={list} style={{ flex: 1, marginHorizontal: 16 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingVertical: 16 }}
            data={loaded ? rows : []} keyExtractor={row => String(row.item.id)}
            ListEmptyComponent={<View className="flex-1 items-center justify-center gap-item">
              {!loaded && !failed ? <ActivityIndicator color={c.primary} /> : <>
                <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-secondary">
                  <View style={{ transform: [{ rotate: "-12deg" }] }}><Icon name="message.fill" size={43} color={c.primary} /></View>
                  <View className="absolute h-[34px] w-[34px] items-center justify-center rounded-full bg-card" style={{ bottom: 7, right: 6 }}>
                    <Icon name="heart.fill" size={20} color="#ec5675" />
                  </View>
                </View>
                <T w="d" align="center" className="text-[18px] leading-[30px]">{t(failed ? "reel.unavailable" : "reel.first")}</T>
                {!failed ? <T align="center" className="text-[14px] text-muted-foreground">{t("reel.invite")}</T> : null}
              </>}
            </View>}
            renderItem={({ item: { item, parent, continues } }) => (
              <View style={{ paddingBottom: continues ? 10 : 22 }}>
                {continues ? <View style={{ position: "absolute", ...(isRtl ? { right: 19 } : { left: 19 }), top: parent ? 0 : 45, bottom: 0, width: 2, backgroundColor: c.border }} /> : null}
                {parent ? <View style={{
                  position: "absolute", top: 0, height: 16, width: 25, borderColor: c.border, borderBottomWidth: 2,
                  ...(isRtl ? { right: 19, borderRightWidth: 2, borderBottomRightRadius: 14 } :
                    { left: 19, borderLeftWidth: 2, borderBottomLeftRadius: 14 }),
                }} /> : null}
                <View className="flex-row gap-stack" style={parent ? (isRtl ? { marginRight: 48 } : { marginLeft: 48 }) : undefined}>
                  <Avatar item={item} small={!!parent} />
                  <View className="flex-1">
                    <View style={{
                      borderRadius: 18, ...(isRtl ? { borderTopRightRadius: 5 } : { borderTopLeftRadius: 5 }), paddingHorizontal: 14, paddingVertical: 10,
                      backgroundColor: parent ? c.secondary : c.background,
                      borderWidth: 1, borderColor: reply?.id === item.id ? c.primary : "transparent",
                    }}>
                      <View className="flex-row items-center justify-between gap-stack">
                        <T w="b" numberOfLines={1} className="flex-1 text-[14px]">{name(item)}</T>
                        <T className="text-[11px] text-muted-foreground">{time(item.created)}</T>
                      </View>
                      {parent ? <View className="flex-row items-center gap-inline">
                        <View style={{ transform: [{ scaleX: isRtl ? -1 : 1 }] }}><Icon name="arrow.uturn.backward" size={14} color={c.primary} /></View>
                        <T w="m" numberOfLines={1} className="flex-1 text-[12px] leading-[20px] text-primary dark:text-neon">
                          {replyTo(parent)}
                        </T>
                      </View> : null}
                      <T selectable className="mt-inline text-[15px] leading-[24px]">{item.body}</T>
                    </View>
                    {!parent ? <Pressable accessibilityRole="button" disabled={sending} onPress={() => { setReply(item); input.current?.focus(); }}
                      className="min-h-[34px] flex-row items-center gap-inline self-start px-item active:opacity-60">
                      <View style={{ transform: [{ scaleX: isRtl ? -1 : 1 }] }}><Icon name="arrow.uturn.backward" size={16} color={c.primary} /></View>
                      <T w="b" className="text-[13px] text-primary dark:text-neon">{t("reel.reply")}</T>
                    </Pressable> : null}
                  </View>
                </View>
              </View>
            )}
            ListFooterComponent={loaded && (stats?.threads ?? 0) > limit && limit < 200 ?
              <Pressable onPress={social.more} className="p-item"><T align="center">{t("reel.more")}</T></Pressable> : undefined}
          />
          <View className="gap-stack border-t-hairline border-border px-item pt-item">
            {error ? <T className="text-destructive">{t(error)}</T> : null}
            {reply ? <View className="flex-row items-center gap-stack rounded-control bg-secondary px-item py-stack"
              style={{ ...(isRtl ? { borderRightWidth: 4 } : { borderLeftWidth: 4 }), borderColor: c.primary }}>
              <View className="flex-1">
                <T w="b" numberOfLines={1} className="text-[13px] leading-[20px] text-primary dark:text-neon">{replyTo(reply)}</T>
                <T numberOfLines={1} className="text-[13px] leading-[20px] text-muted-foreground">{reply.body}</T>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t("reel.close")} disabled={sending} hitSlop={10} onPress={() => setReply(undefined)}>
                <Icon name="xmark.circle" color={c.mutedForeground} />
              </Pressable>
            </View> : null}
            <View className="flex-row items-center gap-stack rounded-[26px] bg-background p-inline" style={{ borderWidth: 1, borderColor: reply ? c.primary : c.border }}>
              <TextInput ref={input} value={body} onChangeText={setBody} editable={loaded && !sending} maxLength={500} multiline numberOfLines={1}
                accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={c.mutedForeground}
                className="min-h-[44px] flex-1 rounded-[22px] px-item py-item text-[15px] text-foreground"
                style={{ maxHeight: 108, textAlign: isRtl ? "right" : "left", writingDirection: isRtl ? "rtl" : "ltr", outlineWidth: 0 }} />
              <Pressable accessibilityRole="button" accessibilityLabel={t("reel.send")} disabled={!body.trim() || sending || !loaded}
                onPress={send} style={{ opacity: body.trim() ? 1 : 0.5 }} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary">
                {sending ? <ActivityIndicator color="#fff" /> : <Icon name="arrow.up" color="#fff" />}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
