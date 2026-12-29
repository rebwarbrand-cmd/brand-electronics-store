// Brand Electronic — facts from brandelectronic.store.
export const store = {
  name: "براند إلكترونيك",
  latin: "BRAND ELECTRONIC",
  city: "رانية",
  address: "رانية، حي نوروز، الشارع الرئيسي المزدوج، أسفل فرماني بقال",
  whatsapp: "9647501740030",
  maps: "https://maps.app.goo.gl/N6kaseRKRzmcbtyy6",
  socials: [
    { id: "instagram", label: "إنستغرام", detail: "+20K متابع", url: "https://www.instagram.com/brand_electronic_ranya/", icon: "camera" },
    { id: "tiktok", label: "تيك توك", detail: "+20K متابع", url: "https://www.tiktok.com/@brand.electronic.ranya", icon: "play" },
    { id: "facebook", label: "فيسبوك", detail: "+14K متابع", url: "https://www.facebook.com/brandelectronicranya/", icon: "person.2" },
  ],
  why: [
    { icon: "shield", title: "ضمان رسمي", detail: "أجهزتنا تُباع بضمان رسمي." },
    { icon: "sparkles", title: "أحدث الأجهزة", detail: "موديلات حديثة بجودة عالية." },
    { icon: "storefront", title: "معرض واسع", detail: "شاهد الجهاز عن قرب قبل أن تشتريه." },
  ],
} as const;

/** The showroom neon line, for animated views that take a style, not a class; same in light and dark. */
export const neon = { fill: "#5ee08f", ink: "#0c2a1c" } as const;

/** Scrims laid over photographs so white type stays readable; the same in light and dark. */
export const scrim = { clear: "rgba(6,20,15,0)", soft: "rgba(6,20,15,0.45)", deep: "rgba(6,20,15,0.82)" } as const;
