import type { ImageProps } from "expo-image";

type ImageSourcePropType = ImageProps["source"];

export type Category = { id: string; name: string; image: ImageSourcePropType };

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  oldPrice?: number;
  image: ImageSourcePropType;
  summary: string;
  specs: readonly { label: string; value: string }[];
  /** null/undefined = untracked (always sellable); 0 = sold out. */
  stock?: number | null;
};

export type Banner = { id: string; title: string; detail: string; cta: string; image: ImageSourcePropType; href: string };

export const categories: readonly Category[] = [
  { id: "tv", name: "الشاشات والتلفزيونات", image: require("../../assets/categories/tv.jpg") },
  { id: "fridges", name: "الثلاجات والمجمدات", image: require("../../assets/categories/fridges.jpg") },
  { id: "laundry", name: "الغسالات والنشافات", image: require("../../assets/categories/laundry.jpg") },
  { id: "cookers", name: "الطباخات", image: require("../../assets/categories/cookers.jpg") },
  { id: "ovens", name: "الأفران والمايكروويف", image: require("../../assets/categories/ovens.jpg") },
  { id: "dishwashers", name: "غسالات الصحون", image: require("../../assets/categories/dishwashers.jpg") },
];

export const brands = ["SAMSUNG", "LG", "Hisense", "HITACHI", "Beko", "Toshiba", "Xiaomi", "Mondo", "RK"] as const;

// Sample catalogue for the design: names, prices and specifications are placeholders until the real ones are added.
export const products: readonly Product[] = [
  {
    id: "samsung-qled-65",
    name: "شاشة سامسونج QLED ذكية 65 بوصة 4K",
    brand: "SAMSUNG",
    category: "tv",
    price: 1150000,
    oldPrice: 1350000,
    image: require("../../assets/products/tv65.jpg"),
    summary: "ألوان غنية وصورة 4K واضحة مع نظام ذكي وتطبيقات جاهزة.",
    specs: [
      { label: "الحجم", value: "65 بوصة" },
      { label: "الدقة", value: "4K UHD" },
      { label: "النظام", value: "تلفزيون ذكي" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "lg-oled-55",
    name: "شاشة إل جي OLED ذكية 55 بوصة",
    brand: "LG",
    category: "tv",
    price: 1490000,
    image: require("../../assets/products/tv55.jpg"),
    summary: "أسود حقيقي وتباين عالٍ بتصميم نحيف جداً.",
    specs: [
      { label: "الحجم", value: "55 بوصة" },
      { label: "اللوحة", value: "OLED" },
      { label: "النظام", value: "تلفزيون ذكي" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "hitachi-sbs",
    name: "ثلاجة هيتاشي بابين جانبيين مع موزع ماء",
    brand: "HITACHI",
    category: "fridges",
    price: 1650000,
    oldPrice: 1850000,
    image: require("../../assets/products/fridge-sbs.jpg"),
    summary: "سعة كبيرة للعائلة مع تبريد بدون ثلج وموزع ماء.",
    specs: [
      { label: "السعة", value: "22 قدم" },
      { label: "التبريد", value: "بدون ثلج" },
      { label: "اللون", value: "ستيل" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "beko-top-freezer",
    name: "ثلاجة بيكو بفريزر علوي 16 قدم",
    brand: "Beko",
    category: "fridges",
    price: 620000,
    image: require("../../assets/products/fridge-top.jpg"),
    summary: "ثلاجة عملية بفريزر علوي ولون غرافيت أنيق.",
    specs: [
      { label: "السعة", value: "16 قدم" },
      { label: "التبريد", value: "بدون ثلج" },
      { label: "اللون", value: "غرافيت" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "lg-washer-9",
    name: "غسالة إل جي أوتوماتيك تحميل أمامي 9 كغم",
    brand: "LG",
    category: "laundry",
    price: 585000,
    oldPrice: 650000,
    image: require("../../assets/products/washer.jpg"),
    summary: "غسيل هادئ وبرامج متعددة مع شاشة رقمية.",
    specs: [
      { label: "السعة", value: "9 كغم" },
      { label: "التحميل", value: "أمامي" },
      { label: "اللون", value: "أبيض" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "hisense-dryer-8",
    name: "نشافة هايسنس 8 كغم",
    brand: "Hisense",
    category: "laundry",
    price: 540000,
    image: require("../../assets/products/dryer.jpg"),
    summary: "تجفيف سريع للملابس بلون أسود مطفي.",
    specs: [
      { label: "السعة", value: "8 كغم" },
      { label: "النوع", value: "نشافة" },
      { label: "اللون", value: "أسود" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "mondo-cooker-90",
    name: "طباخ موندو غاز 5 عيون 90 سم",
    brand: "Mondo",
    category: "cookers",
    price: 475000,
    oldPrice: 560000,
    image: require("../../assets/products/cooker.jpg"),
    summary: "خمس عيون مع فرن واسع وحوامل حديد متينة.",
    specs: [
      { label: "العيون", value: "5 عيون" },
      { label: "العرض", value: "90 سم" },
      { label: "الخامة", value: "ستيل" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "samsung-microwave-32",
    name: "مايكروويف سامسونج 32 لتر",
    brand: "SAMSUNG",
    category: "ovens",
    price: 145000,
    image: require("../../assets/products/microwave.jpg"),
    summary: "تسخين وطهي سريع مع شاشة رقمية.",
    specs: [
      { label: "السعة", value: "32 لتر" },
      { label: "التحكم", value: "رقمي" },
      { label: "اللون", value: "أسود / ستيل" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "rk-oven-60",
    name: "فرن كهربائي RK 60 لتر",
    brand: "RK",
    category: "ovens",
    price: 165000,
    image: require("../../assets/products/oven.jpg"),
    summary: "فرن واسع للخبز والشوي مع إضاءة داخلية.",
    specs: [
      { label: "السعة", value: "60 لتر" },
      { label: "النوع", value: "كهربائي" },
      { label: "اللون", value: "أسود / ستيل" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
  {
    id: "hitachi-dishwasher-14",
    name: "غسالة صحون هيتاشي 14 مكان",
    brand: "HITACHI",
    category: "dishwashers",
    price: 690000,
    oldPrice: 1150000,
    image: require("../../assets/products/dishwasher.jpg"),
    summary: "تنظيف قوي لـ 14 مكاناً مع برامج اقتصادية.",
    specs: [
      { label: "السعة", value: "14 مكان" },
      { label: "اللون", value: "ستيل" },
      { label: "البرامج", value: "متعددة" },
      { label: "الضمان", value: "ضمان رسمي" },
    ],
  },
];

export const banners: readonly Banner[] = [
  {
    id: "home",
    title: "كل أجهزة بيتك في مكان واحد",
    detail: "خصومات تصل إلى 40%",
    cta: "شاهد العروض",
    image: require("../../assets/banners/banner-kitchen.jpg"),
    href: "/offers",
  },
  {
    id: "tv",
    title: "شاشات جديدة وصلت",
    detail: "سامسونج · إل جي · هايسنس",
    cta: "تصفّح الشاشات",
    image: require("../../assets/banners/banner-tv.jpg"),
    href: "/category/tv",
  },
  {
    id: "visit",
    title: "زورونا في المعرض",
    detail: "شاهد الجهاز عن قرب قبل أن تشتريه",
    cta: "موقع المعرض",
    image: require("../../assets/banners/storefront.jpg"),
    href: "/store",
  },
];

export const OFFERS_ID = "offers";

export function findProduct(id: string | undefined): Product | undefined {
  return products.find((p) => p.id === id);
}

export function offers(): Product[] {
  return products.filter((p) => p.oldPrice && p.oldPrice > p.price);
}

export function productsIn(categoryId: string): Product[] {
  return categoryId === OFFERS_ID ? offers() : products.filter((p) => p.category === categoryId);
}

export function categoryName(id: string): string {
  return id === OFFERS_ID ? "العروض" : (categories.find((c) => c.id === id)?.name ?? "القسم");
}

export function searchProducts(query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...products];
  return products.filter((p) =>
    [p.name, p.brand, categoryName(p.category)].some((field) => field.toLowerCase().includes(q)),
  );
}

export type Reel = { id: string; title: string; url: string; category: string; cover: ImageSourcePropType; videoUrl?: string };

// Store post links and covers for offline startup or when Instagram cannot provide a video URL.
export const reels: readonly Reel[] = [
  {
    id: "tvs",
    title: "تلفزيونات جديدة",
    url: "https://www.instagram.com/brand_electronic_ranya/reel/DhdFUqqoYt-/",
    category: "tv",
    cover: require("../../assets/reels/tvs.jpg"),
  },
  {
    id: "samsung",
    title: "شاشات سامسونج",
    url: "https://www.instagram.com/brand_electronic_ranya/reel/DhYlBOtNsHD/",
    category: "tv",
    cover: require("../../assets/reels/samsung.jpg"),
  },
  {
    id: "cookers",
    title: "الطباخات",
    url: "https://www.instagram.com/brand_electronic_ranya/reel/DhLu16shAfP/",
    category: "cookers",
    cover: require("../../assets/reels/cookers.jpg"),
  },
];
