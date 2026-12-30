// Seeds the Brand Electronic Supabase project via PostgREST (mirrors seed.sql).
// Usage: node seed.mjs <url> <secret-key>
const [url, key] = process.argv.slice(2);
if (!url || !key) { console.error("usage: node seed.mjs <url> <secret>"); process.exit(1); }

const tables = {
  categories: [
    { id: "tv", name: "الشاشات والتلفزيونات", sort: 0 },
    { id: "fridges", name: "الثلاجات والمجمدات", sort: 1 },
    { id: "laundry", name: "الغسالات والنشافات", sort: 2 },
    { id: "cookers", name: "الطباخات", sort: 3 },
    { id: "ovens", name: "الأفران والمايكروويف", sort: 4 },
    { id: "dishwashers", name: "غسالات الصحون", sort: 5 },
  ],
  products: [
    { id: "samsung-qled-65", name: "شاشة سامسونج QLED ذكية 65 بوصة 4K", brand: "SAMSUNG", category: "tv", price: 1150000, old_price: 1350000, summary: "ألوان غنية وصورة 4K واضحة مع نظام ذكي وتطبيقات جاهزة.", specs: [{ label: "الحجم", value: "65 بوصة" }, { label: "الدقة", value: "4K UHD" }, { label: "النظام", value: "تلفزيون ذكي" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 0 },
    { id: "lg-oled-55", name: "شاشة إل جي OLED ذكية 55 بوصة", brand: "LG", category: "tv", price: 1490000, old_price: null, summary: "أسود حقيقي وتباين عالٍ بتصميم نحيف جداً.", specs: [{ label: "الحجم", value: "55 بوصة" }, { label: "اللوحة", value: "OLED" }, { label: "النظام", value: "تلفزيون ذكي" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 1 },
    { id: "hitachi-sbs", name: "ثلاجة هيتاشي بابين جانبيين مع موزع ماء", brand: "HITACHI", category: "fridges", price: 1650000, old_price: 1850000, summary: "سعة كبيرة للعائلة مع تبريد بدون ثلج وموزع ماء.", specs: [{ label: "السعة", value: "22 قدم" }, { label: "التبريد", value: "بدون ثلج" }, { label: "اللون", value: "ستيل" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 2 },
    { id: "beko-top-freezer", name: "ثلاجة بيكو بفريزر علوي 16 قدم", brand: "Beko", category: "fridges", price: 620000, old_price: null, summary: "ثلاجة عملية بفريزر علوي ولون غرافيت أنيق.", specs: [{ label: "السعة", value: "16 قدم" }, { label: "التبريد", value: "بدون ثلج" }, { label: "اللون", value: "غرافيت" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 3 },
    { id: "lg-washer-9", name: "غسالة إل جي أوتوماتيك تحميل أمامي 9 كغم", brand: "LG", category: "laundry", price: 585000, old_price: 650000, summary: "غسيل هادئ وبرامج متعددة مع شاشة رقمية.", specs: [{ label: "السعة", value: "9 كغم" }, { label: "التحميل", value: "أمامي" }, { label: "اللون", value: "أبيض" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 4 },
    { id: "hisense-dryer-8", name: "نشافة هايسنس 8 كغم", brand: "Hisense", category: "laundry", price: 540000, old_price: null, summary: "تجفيف سريع للملابس بلون أسود مطفي.", specs: [{ label: "السعة", value: "8 كغم" }, { label: "النوع", value: "نشافة" }, { label: "اللون", value: "أسود" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 5 },
    { id: "mondo-cooker-90", name: "طباخ موندو غاز 5 عيون 90 سم", brand: "Mondo", category: "cookers", price: 475000, old_price: 560000, summary: "خمس عيون مع فرن واسع وحوامل حديد متينة.", specs: [{ label: "العيون", value: "5 عيون" }, { label: "العرض", value: "90 سم" }, { label: "الخامة", value: "ستيل" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 6 },
    { id: "samsung-microwave-32", name: "مايكروويف سامسونج 32 لتر", brand: "SAMSUNG", category: "ovens", price: 145000, old_price: null, summary: "تسخين وطهي سريع مع شاشة رقمية.", specs: [{ label: "السعة", value: "32 لتر" }, { label: "التحكم", value: "رقمي" }, { label: "اللون", value: "أسود / ستيل" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 7 },
    { id: "rk-oven-60", name: "فرن كهربائي RK 60 لتر", brand: "RK", category: "ovens", price: 165000, old_price: null, summary: "فرن واسع للخبز والشوي مع إضاءة داخلية.", specs: [{ label: "السعة", value: "60 لتر" }, { label: "النوع", value: "كهربائي" }, { label: "اللون", value: "أسود / ستيل" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 8 },
    { id: "hitachi-dishwasher-14", name: "غسالة صحون هيتاشي 14 مكان", brand: "HITACHI", category: "dishwashers", price: 690000, old_price: 1150000, summary: "تنظيف قوي لـ 14 مكاناً مع برامج اقتصادية.", specs: [{ label: "السعة", value: "14 مكان" }, { label: "اللون", value: "ستيل" }, { label: "البرامج", value: "متعددة" }, { label: "الضمان", value: "ضمان رسمي" }], sort: 9 },
  ],
  banners: [
    { id: "home", title: "كل أجهزة بيتك في مكان واحد", detail: "خصومات تصل إلى 40%", cta: "شاهد العروض", href: "/offers", sort: 0 },
    { id: "tv", title: "شاشات جديدة وصلت", detail: "سامسونج · إل جي · هايسنس", cta: "تصفّح الشاشات", href: "/category/tv", sort: 1 },
    { id: "visit", title: "زورونا في المعرض", detail: "شاهد الجهاز عن قرب قبل أن تشتريه", cta: "موقع المعرض", href: "/store", sort: 2 },
  ],
  reels: [
    { id: "tvs", title: "تلفزيونات جديدة", url: "https://www.instagram.com/brand_electronic_ranya/reel/DhdFUqqoYt-/", category: "tv", sort: 0 },
    { id: "samsung", title: "شاشات سامسونج", url: "https://www.instagram.com/brand_electronic_ranya/reel/DhYlBOtNsHD/", category: "tv", sort: 1 },
    { id: "cookers", title: "الطباخات", url: "https://www.instagram.com/brand_electronic_ranya/reel/DhLu16shAfP/", category: "cookers", sort: 2 },
  ],
  ads: [
    { id: "flash-dishwasher", kind: "flash", product_id: "hitachi-dishwasher-14", brand: null, line: null, words: null, sort: 0 },
    { id: "brand-samsung", kind: "brand", product_id: null, brand: "SAMSUNG", line: "شاشات QLED بألوان أغنى", words: null, sort: 1 },
    { id: "spot-fridge", kind: "spot", product_id: "hitachi-sbs", brand: null, line: "ثلاجة العائلة بسعر العرض", words: null, sort: 2 },
    { id: "ticker-brands", kind: "ticker", product_id: null, brand: null, line: null, words: ["SAMSUNG", "LG", "Hisense", "HITACHI", "Beko", "Toshiba", "Xiaomi", "Mondo"], sort: 3 },
    { id: "brand-lg", kind: "brand", product_id: null, brand: "LG", line: "غسيل هادئ وصورة OLED", words: null, sort: 4 },
    { id: "flash-cooker", kind: "flash", product_id: "mondo-cooker-90", brand: null, line: null, words: null, sort: 5 },
    { id: "spot-tv", kind: "spot", product_id: "samsung-qled-65", brand: null, line: "السينما في بيتك", words: null, sort: 6 },
    { id: "visit-store", kind: "visit", product_id: null, brand: null, line: null, words: null, sort: 7 },
  ],
};

for (const [table, rows] of Object.entries(tables)) {
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=representation",
    },
    body: JSON.stringify(rows),
  });
  const body = await res.text();
  if (!res.ok) { console.error(`${table}: ${res.status} ${body}`); process.exit(1); }
  console.log(`${table}: ${JSON.parse(body).length} rows`);
}
