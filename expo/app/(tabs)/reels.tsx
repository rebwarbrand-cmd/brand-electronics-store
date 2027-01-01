import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { SFSymbol } from "expo-symbols";
import { VideoView, type VideoPlayer } from "expo-video";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, FlatList, Linking, Platform, Pressable, View } from "react-native";

import { useTabBarClearance } from "@/components/shop/TabBar";
import { Icon } from "@/components/shop/Icon";
import { ReelComments } from "@/components/shop/ReelComments";
import { ReelTouch } from "@/components/shop/ReelTouch";
import { T } from "@/components/shop/T";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { installGestureUnmute } from "@/lib/gesture";
import { useReduceMotion } from "@/lib/motion";
import { installReelPaging } from "@/lib/reelPaging";
import { neon, scrim, store } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import type { Reel } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { REEL_AHEAD, REEL_BEHIND, useReelPlayers } from "@/lib/shop/reelPool";
import { useReelSocial } from "@/lib/shop/reelSocial";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { useReels } from "@/lib/shop/useReels";

const fill = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

/** The slice of HTMLVideoElement we touch; `lib.dom` isn't in the native tsconfig. */
type WebVideo = {
  preload: string;
  muted: boolean;
  buffered: { length: number };
  play: () => Promise<void> | undefined;
  pause: () => void;
};

export default function ReelsScreen() {
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const reels = useReels(focused);
  // A reel advert deep-links here with `start`: open that clip instead of the first one.
  const { start } = useLocalSearchParams<{ start?: string }>();
  const [height, setHeight] = useState(0);
  // The opening index is settled on first render — the shared feed cache means the list is already stable by then.
  const initialRef = useRef<number | null>(null);
  if (initialRef.current === null) {
    const found = start ? reels.findIndex((r) => r.id === start) : -1;
    initialRef.current = found > 0 ? found : 0;
  }
  const [active, setActive] = useState(initialRef.current);
  // One reel fills the screen down to the tab bar.
  const page = Math.max(0, height - clearance);
  const reduceMotion = useReduceMotion();
  const players = useReelPlayers(reels, active, focused);
  const activeRef = useRef(active);
  activeRef.current = active;
  const listRef = useRef<FlatList<Reel>>(null);
  const reelsRef = useRef(reels);
  reelsRef.current = reels;
  // Tapping another reel advert while this screen is already mounted jumps straight to it.
  useEffect(() => {
    if (!start || page <= 0) return;
    const index = reelsRef.current.findIndex((r) => r.id === start);
    if (index > 0 && index !== activeRef.current) {
      listRef.current?.scrollToOffset({ offset: index * page, animated: false });
      setActive(index);
    }
  }, [start, page]);
  // Any real interaction unmutes the clip playing right now (not a stale once-listener).
  useEffect(() => {
    if (!focused || Platform.OS !== "web") return;
    return installGestureUnmute(() => players(activeRef.current));
  }, [focused, players]);
  useEffect(() => {
    if (focused && page > 0) return installReelPaging(reduceMotion);
  }, [focused, page, reduceMotion]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: { index?: number; isViewable: boolean }[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.index != null) setActive(first.index);
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  return (
    <View className="flex-1" style={[rtl, { backgroundColor: "#07100e" }]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {focused ? <StatusBar style="light" /> : null}
      {page > 0 ? (
        <FlatList
          ref={listRef}
          nativeID="reel-pager"
          style={{ height: page, flexGrow: 0, width: "100%", maxWidth: 600, alignSelf: "center" }}
          data={reels}
          extraData={active}
          initialNumToRender={3}
          initialScrollIndex={initialRef.current}
          // Web pages carry their own <video>, so the warm window must stay mounted; native players buffer offscreen.
          windowSize={Platform.OS === "web" ? REEL_AHEAD + REEL_BEHIND + 3 : 5}
          keyExtractor={(r) => r.id}
          pagingEnabled
          snapToInterval={page}
          disableIntervalMomentum
          decelerationRate="fast"
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          getItemLayout={(_, index) => ({ length: page, offset: page * index, index })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          renderItem={({ item, index }) => (
            <ReelPage
              reel={item}
              height={page}
              player={players(index)}
              playing={focused && index === active}
              prepared={focused && Math.abs(index - active) <= (Platform.OS === "web" ? REEL_AHEAD : 1)}
              preheated={Math.abs(index - active) <= 3}
            />
          )}
        />
      ) : null}
    </View>
  );
}

function ReelPage({
  reel,
  height,
  player,
  playing,
  prepared,
  preheated,
}: {
  reel: Reel;
  height: number;
  player?: VideoPlayer;
  playing: boolean;
  prepared: boolean;
  preheated: boolean;
}) {
  const social = useReelSocial(reel.id, playing, preheated);
  const { isReelLiked, toggleReelLike } = useShop();
  const { t } = useI18n();
  const toast = useToast();
  const liked = social.stats?.liked ?? isReelLiked(reel.id);
  const setLiked = async (next: boolean) => {
    if (!social.stats && social.failed) {
      if (isReelLiked(reel.id) !== next) toggleReelLike(reel.id);
      toast.show({ message: t("reel.local"), symbol: "heart" });
      return;
    }
    try {
      await social.like(next);
    } catch {
      toast.show({ message: t("reel.unavailable"), symbol: "xmark.circle" });
    }
  };
  const addLike = () => { if (!liked) void setLiked(true); };
  return (
    <View
      className="overflow-hidden bg-black dark:bg-black"
      style={{ height }}
    >
      <Image source={reel.cover} recyclingKey={reel.id} contentFit="cover" transition={180} style={fill} />
      {!reel.videoUrl ? <CoverReel reel={reel} onLike={addLike} /> : prepared && player ?
        <VideoReel key={reel.videoUrl} reel={reel} player={player} active={playing} preheated={preheated} onLike={addLike} /> : <Shade />}

      <ReelOverlay reel={reel} liked={liked} social={social} toggle={() => { tick(); void setLiked(!liked); }} />
      {playing && social.limit > 0 ? <ReelComments social={social} /> : null}
    </View>
  );
}

function Shade() {
  return <LinearGradient colors={["#02100ed4", "#00000000", "#00000000", "#03110ff5"]}
    locations={[0, 0.21, 0.47, 1]} style={fill} pointerEvents="none" />;
}

/** A warmed clip shows its buffered frame instantly; `preheated` clips download fully, farther ones keep metadata. */
function VideoReel({ reel, player, active, preheated, onLike }: {
  reel: Reel; player: VideoPlayer; active: boolean; preheated: boolean; onLike: () => void;
}) {
  const { t } = useI18n();
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const view = useRef<ComponentRef<typeof VideoView>>(null);
  const [status, setStatus] = useState(player.status);
  const [playing, setPlaying] = useState(player.playing);
  // Distinguishes "user paused by hand" from "autoplay got blocked" — only the latter may auto-resume.
  const [userPaused, setUserPaused] = useState(false);
  // True once the muted fallback fired; keeps the centre play icon hidden during the retry window.
  const [blocked, setBlocked] = useState(false);

  // Web: `preload=auto` fills the element's media buffer while paused; a one-shot muted
  // kick guarantees the pipeline starts even if the attribute landed after the first fetch.
  const webEl = () =>
    (view.current as { nativeRef?: { current?: WebVideo } } | null)?.nativeRef?.current;
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const el = webEl();
    if (el) el.preload = preheated || active ? "auto" : "metadata";
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [preheated, active]);
  const kicked = useRef(false);
  useEffect(() => {
    if (Platform.OS !== "web" || kicked.current || (!preheated && !active)) return;
    kicked.current = true;
    const el = webEl();
    if (!el || el.buffered.length || active) return;
    el.muted = true;
    const warming = el.play();
    warming?.then(() => setTimeout(() => el.pause(), 1000)).catch(() => {});
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [preheated, active]);

  useEffect(() => {
    const state = player.addListener("statusChange", event => setStatus(event.status));
    const playback = player.addListener("playingChange", event => setPlaying(event.isPlaying));
    const time = player.addListener("timeUpdate", event => {
      if (player.duration > 0) setProgress(Math.min(1, event.currentTime / player.duration));
    });
    setStatus(player.status);
    return () => { state.remove(); playback.remove(); time.remove(); };
  }, [player]);

  useEffect(() => {
    player.muted = !active;
    player.timeUpdateEventInterval = active ? 0.25 : 0;
    if (active) {
      if (player.currentTime > 2) player.currentTime = 0;
      player.play();
    } else {
      player.pause();
    }
  }, [active, player]);

  // Browsers can refuse an unmuted play() without a gesture. Fall back to muted playback so
  // the clip never stalls — but only once per activation, or a mid-playback stall would
  // re-mute a video the user already unmuted.
  const fallbackUsed = useRef(false);
  useEffect(() => {
    fallbackUsed.current = false;
    setBlocked(false);
  }, [active]);
  useEffect(() => {
    if (!active || playing || userPaused || fallbackUsed.current) return;
    const retry = setTimeout(() => {
      if (player.playing) return;
      fallbackUsed.current = true;
      setBlocked(true);
      player.muted = true;
      player.play();
    }, 250);
    return () => clearTimeout(retry);
  }, [active, playing, userPaused, player]);

  useEffect(() => {
    if (!ready && !playing) return;
    Animated.timing(opacity, { toValue: 1, duration: reduceMotion ? 0 : 200, useNativeDriver: true }).start();
  }, [ready, playing, opacity, reduceMotion]);

  if (status === "error") return <CoverReel reel={reel} onLike={onLike} />;
  return (
    <View style={fill}>
      <Animated.View style={[fill, { opacity }]}>
        <VideoView ref={view} player={player} style={fill} contentFit="cover" playsInline nativeControls={false}
          surfaceType="textureView" onFirstFrameRender={() => setReady(true)} />
      </Animated.View>
      <ReelTouch
        label={playing ? t("reel.pause") : t("reel.play")}
        onLike={onLike}
        onTap={() => {
          if (!active) return;
          tick();
          // A muted clip (autoplay fallback) treats the first tap as "sound on" —
          // the user shouldn't have to pause and resume just to hear the video.
          if (player.muted) {
            setUserPaused(false);
            player.muted = false;
            if (!player.playing) player.play();
            return;
          }
          if (player.playing) {
            setUserPaused(true);
            player.pause();
          } else {
            setUserPaused(false);
            player.play();
          }
        }}
      >
        <Shade />
        {active && !playing && status === "readyToPlay" && (userPaused || blocked) ? (
          <View pointerEvents="none" className="flex-1 items-center justify-center">
            <View className="h-[76px] w-[76px] items-center justify-center rounded-full bg-black/40 dark:bg-black/40">
              <Icon name="play.fill" size={40} color="#fff" />
            </View>
          </View>
        ) : active && status === "loading" ? <ActivityIndicator style={fill} color={neon.fill} /> : null}
      </ReelTouch>
      <View pointerEvents="none" className="absolute bg-white/30 dark:bg-white/30" style={{ bottom: 0, height: 3, width: "100%", direction: "ltr" }}>
        <View className="bg-neon" style={{ height: 3, width: `${progress * 100}%` }} />
      </View>
    </View>
  );
}

/** A reel without a clip yet: the cover opens the store's Instagram. */
function CoverReel({ reel, onLike }: { reel: Reel; onLike: () => void }) {
  const { t } = useI18n();
  return (
    <ReelTouch
      label={t("reel.openInsta", { name: reel.title })}
      onLike={onLike}
      onTap={() => Linking.openURL(reel.url).catch(() => {})}
    >
      <Shade />
      <View className="flex-1 items-center justify-center gap-item" style={{ paddingBottom: 62 }}>
        <View className="h-[72px] w-[72px] items-center justify-center rounded-full" style={{ backgroundColor: "#041c16a6", borderWidth: 1.5, borderColor: "#ffffffaa" }}>
          <Icon name="play.fill" size={36} color="#fff" />
        </View>
        <View className="rounded-full px-item py-inline" style={{ backgroundColor: "#031511a8" }}>
          <T w="m" className="text-[13px] leading-[22px] text-white dark:text-white">{t("reel.tapToWatch")}</T>
        </View>
      </View>
    </ReelTouch>
  );
}

/** Title, shop shortcut and the action column shared by both reel kinds. */
function ReelOverlay({ reel, liked, social, toggle }: {
  reel: Reel; liked: boolean; social: ReturnType<typeof useReelSocial>; toggle: () => void;
}) {
  const { t } = useI18n();
  const { categoryName } = useShopData();
  const shopLabel = reel.category ? t("reel.shopCat", { name: categoryName(reel.category) }) : t("common.browseCategories");
  const watch = () => {
    Linking.openURL(reel.url).catch(() => {});
  };

  return (
    <View pointerEvents="box-none" className="absolute flex-row items-end gap-item px-margin" style={{ bottom: 32, start: 0, end: 0 }}>
      <View pointerEvents="box-none" className="flex-1 gap-stack">
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(store.socials[0].url).catch(() => {})}
          className="flex-row items-center gap-stack self-start active:opacity-70">
          <View className="rounded-full" style={{ borderColor: "#95f2c4", borderWidth: 2, padding: 2 }}>
            <Image source={require("../../assets/brand/logo.jpg")} style={{ height: 38, width: 38, borderRadius: 19 }} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <T w="b" numberOfLines={1} className="text-[16px] leading-[24px] text-white dark:text-white">{t("brand.name")}</T>
            <T numberOfLines={1} style={{ writingDirection: "ltr" }} className="text-[12px] leading-[18px] text-white/80 dark:text-white/80">@brand_electronic_ranya</T>
          </View>
        </Pressable>
        {reel.title ? <T numberOfLines={3} w="b" className="text-[18px] leading-[28px] text-white dark:text-white">
          {reel.title}
        </T> : null}
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={shopLabel}
          onPress={() => reel.category ? router.push({ pathname: "/category/[id]", params: { id: reel.category } }) : router.push("/categories")}
          className="mt-inline min-h-[44px] flex-row items-center gap-stack self-start rounded-full px-inset active:opacity-80"
          style={{ backgroundColor: "#abf5d2", maxWidth: "100%" }}
        >
          <Icon name="bag" size={18} color={scrim.deep} />
          <T numberOfLines={2} style={{ flexShrink: 1 }} w="b" className="text-[14px] leading-[22px] text-neon-foreground">
            {shopLabel}
          </T>
        </Pressable>
      </View>
      <View className="overflow-hidden rounded-full" style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(8,18,15,0.32)", shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
  <BlurView intensity={55} tint="dark" style={{ alignItems: "center", gap: 17, paddingHorizontal: 6, paddingVertical: 12 }}>
        <ReelAction
          icon="heart.fill"
          label={t("reel.like")}
          color={liked ? "#fe2c55" : "#fff"}
          selected={liked}
          count={social.stats?.likes}
          onPress={toggle}
        />
        <ReelAction icon="message.fill" label={t("reel.comments")} count={social.stats?.comments} color="#fff" onPress={social.open} />
        <ReelAction icon="camera.fill" label={t("reel.instagram")} color="#fff" onPress={watch} />
        </BlurView>
      </View>
    </View>
  );
}

function ReelAction({ icon, label, color, count, selected, onPress }: { icon: SFSymbol; label: string; color: string; count?: number; selected?: boolean; onPress: () => void }) {
  // The TikTok pop: the heart (or any action) springs once when it turns on.
  const scale = useRef(new Animated.Value(1)).current;
  const wasOn = useRef(false);
  useEffect(() => {
    if (selected && !wasOn.current) {
      scale.setValue(0.55);
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 26, bounciness: 14 }).start();
    }
    wasOn.current = !!selected;
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  const a11y = count === undefined ? label : label + ": " + count;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
    >
      <Animated.View style={{ transform: [{ scale }], shadowColor: "#000", shadowOpacity: 0.45, shadowRadius: 3.5, shadowOffset: { width: 0, height: 1.5 }, elevation: 4 }}>
        <Icon name={icon} size={27} color={color} />
      </Animated.View>
      {count !== undefined ? (
        <T align="center" w="b" className="text-[12.5px] leading-[18px] text-white dark:text-white" style={{ textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } }}>
          {count.toLocaleString("en-US")}
        </T>
      ) : null}
    </Pressable>
  );
}
