-- Brand Electronic — starter catalogue, mirroring the sample data shipped in the app.
-- Run after schema.sql. Leave image_url NULL to keep the app's bundled photos; put a public URL
-- (e.g. a Supabase Storage link) there to replace one. Edit rows freely afterwards.

insert into public.categories (id, name, sort) values
  ('tv', 'الشاشات والتلفزيونات', 0),
  ('fridges', 'الثلاجات والمجمدات', 1),
  ('laundry', 'الغسالات والنشافات', 2),
  ('cookers', 'الطباخات', 3),
  ('ovens', 'الأفران والمايكروويف', 4),
  ('dishwashers', 'غسالات الصحون', 5)
on conflict (id) do nothing;

insert into public.products (id, name, brand, category, price, old_price, summary, specs, sort) values
  ('samsung-qled-65', 'شاشة سامسونج QLED ذكية 65 بوصة 4K', 'SAMSUNG', 'tv', 1150000, 1350000,
   'ألوان غنية وصورة 4K واضحة مع نظام ذكي وتطبيقات جاهزة.',
   '[{"label":"الحجم","value":"65 بوصة"},{"label":"الدقة","value":"4K UHD"},{"label":"النظام","value":"تلفزيون ذكي"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 0),
  ('lg-oled-55', 'شاشة إل جي OLED ذكية 55 بوصة', 'LG', 'tv', 1490000, null,
   'أسود حقيقي وتباين عالٍ بتصميم نحيف جداً.',
   '[{"label":"الحجم","value":"55 بوصة"},{"label":"اللوحة","value":"OLED"},{"label":"النظام","value":"تلفزيون ذكي"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 1),
  ('hitachi-sbs', 'ثلاجة هيتاشي بابين جانبيين مع موزع ماء', 'HITACHI', 'fridges', 1650000, 1850000,
   'سعة كبيرة للعائلة مع تبريد بدون ثلج وموزع ماء.',
   '[{"label":"السعة","value":"22 قدم"},{"label":"التبريد","value":"بدون ثلج"},{"label":"اللون","value":"ستيل"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 2),
  ('beko-top-freezer', 'ثلاجة بيكو بفريزر علوي 16 قدم', 'Beko', 'fridges', 620000, null,
   'ثلاجة عملية بفريزر علوي ولون غرافيت أنيق.',
   '[{"label":"السعة","value":"16 قدم"},{"label":"التبريد","value":"بدون ثلج"},{"label":"اللون","value":"غرافيت"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 3),
  ('lg-washer-9', 'غسالة إل جي أوتوماتيك تحميل أمامي 9 كغم', 'LG', 'laundry', 585000, 650000,
   'غسيل هادئ وبرامج متعددة مع شاشة رقمية.',
   '[{"label":"السعة","value":"9 كغم"},{"label":"التحميل","value":"أمامي"},{"label":"اللون","value":"أبيض"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 4),
  ('hisense-dryer-8', 'نشافة هايسنس 8 كغم', 'Hisense', 'laundry', 540000, null,
   'تجفيف سريع للملابس بلون أسود مطفي.',
   '[{"label":"السعة","value":"8 كغم"},{"label":"النوع","value":"نشافة"},{"label":"اللون","value":"أسود"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 5),
  ('mondo-cooker-90', 'طباخ موندو غاز 5 عيون 90 سم', 'Mondo', 'cookers', 475000, 560000,
   'خمس عيون مع فرن واسع وحوامل حديد متينة.',
   '[{"label":"العيون","value":"5 عيون"},{"label":"العرض","value":"90 سم"},{"label":"الخامة","value":"ستيل"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 6),
  ('samsung-microwave-32', 'مايكروويف سامسونج 32 لتر', 'SAMSUNG', 'ovens', 145000, null,
   'تسخين وطهي سريع مع شاشة رقمية.',
   '[{"label":"السعة","value":"32 لتر"},{"label":"التحكم","value":"رقمي"},{"label":"اللون","value":"أسود / ستيل"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 7),
  ('rk-oven-60', 'فرن كهربائي RK 60 لتر', 'RK', 'ovens', 165000, null,
   'فرن واسع للخبز والشوي مع إضاءة داخلية.',
   '[{"label":"السعة","value":"60 لتر"},{"label":"النوع","value":"كهربائي"},{"label":"اللون","value":"أسود / ستيل"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 8),
  ('hitachi-dishwasher-14', 'غسالة صحون هيتاشي 14 مكان', 'HITACHI', 'dishwashers', 690000, 1150000,
   'تنظيف قوي لـ 14 مكاناً مع برامج اقتصادية.',
   '[{"label":"السعة","value":"14 مكان"},{"label":"اللون","value":"ستيل"},{"label":"البرامج","value":"متعددة"},{"label":"الضمان","value":"ضمان رسمي"}]'::jsonb, 9)
on conflict (id) do nothing;

insert into public.banners (id, title, detail, cta, href, sort) values
  ('home', 'كل أجهزة بيتك في مكان واحد', 'خصومات تصل إلى 40%', 'شاهد العروض', '/offers', 0),
  ('tv', 'شاشات جديدة وصلت', 'سامسونج · إل جي · هايسنس', 'تصفّح الشاشات', '/category/tv', 1),
  ('visit', 'زورونا في المعرض', 'شاهد الجهاز عن قرب قبل أن تشتريه', 'موقع المعرض', '/store', 2)
on conflict (id) do nothing;

insert into public.reels (id, title, url, category, sort) values
  ('tvs', 'تلفزيونات جديدة', 'https://www.instagram.com/brand_electronic_ranya/reel/DhdFUqqoYt-/', 'tv', 0),
  ('samsung', 'شاشات سامسونج', 'https://www.instagram.com/brand_electronic_ranya/reel/DhYlBOtNsHD/', 'tv', 1),
  ('cookers', 'الطباخات', 'https://www.instagram.com/brand_electronic_ranya/reel/DhLu16shAfP/', 'cookers', 2)
on conflict (id) do nothing;

insert into public.ads (id, kind, product_id, brand, line, words, sort) values
  ('flash-dishwasher', 'flash', 'hitachi-dishwasher-14', null, null, null, 0),
  ('brand-samsung', 'brand', null, 'SAMSUNG', 'شاشات QLED بألوان أغنى', null, 1),
  ('spot-fridge', 'spot', 'hitachi-sbs', null, 'ثلاجة العائلة بسعر العرض', null, 2),
  ('ticker-brands', 'ticker', null, null, null, '["SAMSUNG","LG","Hisense","HITACHI","Beko","Toshiba","Xiaomi","Mondo"]'::jsonb, 3),
  ('brand-lg', 'brand', null, 'LG', 'غسيل هادئ وصورة OLED', null, 4),
  ('flash-cooker', 'flash', 'mondo-cooker-90', null, null, null, 5),
  ('spot-tv', 'spot', 'samsung-qled-65', null, 'السينما في بيتك', null, 6),
  ('visit-store', 'visit', null, null, null, null, 7)
on conflict (id) do nothing;
