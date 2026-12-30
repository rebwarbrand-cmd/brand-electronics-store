import { Tabs } from "expo-router/js-tabs";

import { ShopTabBar } from "@/components/shop/TabBar";
import { tr } from "@/lib/shop/i18n";
import { TABS } from "@/lib/tabs";

// The app draws its own tab bar on every platform: the system bars cannot hold the raised offers button.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <ShopTabBar {...props} />}>
      {/* The offers button lives in the bar's middle but opens /offers — a stack page of its own. */}
      {TABS.filter((tab) => tab.name !== "offers").map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tr(tab.titleKey) }} />
      ))}
    </Tabs>
  );
}
