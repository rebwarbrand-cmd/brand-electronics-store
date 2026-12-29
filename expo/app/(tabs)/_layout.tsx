import { Tabs } from "expo-router/js-tabs";

import { ShopTabBar } from "@/components/shop/TabBar";
import { TABS } from "@/lib/tabs";

// The app draws its own tab bar on every platform: the system bars cannot hold the raised offers button.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <ShopTabBar {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
