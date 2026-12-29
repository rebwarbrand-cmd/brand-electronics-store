# Project rules

- The product is the phone app in `expo/` (Expo Router + NativeWind). Why: the owner asked for an iPhone and Android app.
- Shop content is static in `expo/lib/shop/` (catalogue in `data.ts`, cart and favourites in `store.tsx` on AsyncStorage); there is no backend. Why: requested as design only.
- Every screen root spreads `rtl` from `expo/lib/shop/rtl.ts`, and text goes through `components/shop/T.tsx`. Why: the app is Arabic and must lay out right to left on any phone language.
- Tabs use Expo Router's JS `Tabs` with the app's own bar (`components/shop/TabBar.tsx`) on every platform, not `NativeTabs`. Why: the owner wants a sliding selection pill and a larger raised offers button in the middle, which system tab bars cannot hold.
