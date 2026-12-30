// Brand Electronic — facts from brandelectronic.store.
export const store = {
  name: "براند إلكترونيك",
  latin: "BRAND ELECTRONIC",
  city: "رانية",
  address: "رانية، حي نوروز، الشارع الرئيسي المزدوج، أسفل فرماني بقال",
  whatsapp: "9647501740030",
  maps: "https://maps.app.goo.gl/N6kaseRKRzmcbtyy6",
  // Labels/details are i18n keys; `followers` is the count's digits shared by every language.
  socials: [
    { id: "instagram", label: "soc.instagram", followers: "20K", url: "https://www.instagram.com/brand_electronic_ranya/", icon: "camera" },
    { id: "tiktok", label: "soc.tiktok", followers: "20K", url: "https://www.tiktok.com/@brand.electronic.ranya", icon: "play" },
    { id: "facebook", label: "soc.facebook", followers: "14K", url: "https://www.facebook.com/brandelectronicranya/", icon: "person.2" },
  ],
  why: [
    { icon: "shield", title: "perk.warranty", detail: "perk.warrantyDetail" },
    { icon: "sparkles", title: "perk.latest", detail: "perk.latestDetail" },
    { icon: "storefront", title: "perk.showroom", detail: "perk.showroomDetail" },
  ],
} as const;

/** The showroom neon line, for animated views that take a style, not a class; same in light and dark. */
export const neon = { fill: "#5ee08f", ink: "#0c2a1c" } as const;

/** Scrims laid over photographs so white type stays readable; the same in light and dark. */
export const scrim = { clear: "rgba(6,20,15,0)", soft: "rgba(6,20,15,0.45)", deep: "rgba(6,20,15,0.82)" } as const;
