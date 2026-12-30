# الباك إند — Supabase

الخادم هو مشروع Supabase: قاعدة البيانات تقدّم الكتالوج للتطبيق وتخزّن طلبات الزبائن،
ولوحة الإدارة `admin/` (تطبيق ويب مستقل) تدير كل شيء بحساب Supabase Auth.

## الإعداد (مرة واحدة)

1. أنشئ مشروعاً على https://supabase.com (الخطة المجانية تكفي).
2. من **SQL Editor** نفّذ بالترتيب:
   - `supabase/schema.sql` — الجداول وسياسات القراءة العامة وكتابة الطلبات.
   - `supabase/seed.sql` — الكتالوج الافتتاحي، أو `node seed.mjs <url> <secret-key>`.
   - `supabase/admin.sql` — `is_admin()` + سياسات الكتابة للإدمن + سياسات التخزين.
3. من **Authentication → Users → Add user** أنشئ حساب الإدمن، ثم سجّله:
   `insert into admin_users (user_id) values ('<معرّف المستخدم>');`
   (ملف `admin.sql` يحوي المستخدم الأصلي `admin@brandelectronic.store` كمثال.)
4. من **Storage** أنشئ حاوية `media` عامة (public).
5. من **Project Settings → API** انسخ `Project URL` و`sb_publishable_…` وضعهما في:
   - `expo/.env` — `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `admin/.env` — `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
6. التطبيق: `npm run dev` داخل `expo/` — اللوحة: `npm run dev` داخل `admin/` (المنفذ 5174).

بدون متغيرات `expo/.env` يعمل التطبيق كاملاً على البيانات المحلية المرفقة.

## الأمان

- التطبيق يستخدم المفتاح **العام** فقط (`sb_publishable_…`).
- مفتاح `sb_secret_…` (service role) يتجاوز كل القيود — لا يدخل أي ملف داخل `expo/` أو `admin/`،
  ويُستخدم فقط لسكربتات التشغيل من جهازك مثل `seed.mjs`.
- كل عمليات الكتابة على الكتالوج والطلبات محصورة بـ`is_admin()` (جدول `admin_users`).
- الطلبات: أي شخص يُنشئ طلباً، والقراءة/التعديل/الحذف للإدمن فقط.

## الصور

أعمدة `image_url` / `cover_url` / `video_url` تقبل رابطاً عاماً. ارفعها من اللوحة —
تصل إلى حاوية `media` في Supabase Storage — أو الصق أي رابط. الحقول الفارغة تبقي
أصول التطبيق المرفقة.

## الجداول

| جدول | الوصف |
| --- | --- |
| `categories` | الأقسام |
| `products` | المنتجات (السعر بالدينار العراقي؛ `old_price` فوق `price` = عرض) |
| `banners` | بانرات الرئيسية (`href` مسار داخل التطبيق) |
| `reels` | الريلز: `video_url` للتشغيل داخل التطبيق، `url` لفتح إنستغرام |
| `ads` | إعلانات فيد الرئيسية (`flash/spot/brand/ticker/visit`) |
| `orders` | الطلبات — إنشاء عام، الإدارة للإدمن فقط |
| `admin_users` | معرّفات مستخدمي Supabase Auth المخوّلين بالإدارة |

## لوحة الإدارة `admin/`

React + Vite + Tailwind، بالعربية RTL: طلبات (حالات/حذف)، منتجات وأقسام (إضافة/تعديل/حذف
مع رفع الصور)، بانرات وريلز وإعلانات، ولوحة إحصائيات. للنشر على Vercel أو أي استضافة ثابتة:
`npm run build` داخل `admin/` ثم ارفع `dist/` مع متغيري البيئة.

## تفاعلات الريلز داخل التطبيق

1. نفّذ `supabase/reel-social.sql` في SQL Editor لمشروع التطبيق. يدعم إعادة التنفيذ ولا يتطلب إعادة زرع البيانات.
2. من Authentication → Sign In / Providers فعّل **Allow anonymous sign-ins** واحفظ التغييرات.
3. حدّث صفحة الريلز واختبر بهويتين من متصفحين مختلفين. تُنشأ جلسة الزائر عند أول تفاعل كتابي فقط.
   لكل هوية إعجاب واحد لكل ريل. حذف بيانات التطبيق أو الانتقال لجهاز آخر ينشئ هوية جديدة.
   تظهر التعليقات باسم مستعار لا يعتمد على بيانات التوصيل. الأعداد تخص التطبيق وليست أعداد إنستغرام.
   الإعجابات المحلية السابقة لا تُرفع تلقائياً. عند تعذر الاتصال لا يُعرض عدّاد وهمي.

## ربط ريلز إنستغرام

1. استخدم حساب الشركة الاحترافي `@brand_electronic_ranya` (Business أو Creator).
   في [Meta for Developers](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started)
   اختر Instagram API with Unified Login وشارك حساب الشركة مع التطبيق.
   اختر `instagram_basic` للقراءة فقط واستخدم Business Integration System User Access Token.
   الدالة المحلية تستخدم `graph.facebook.com` وتتحقق من اسم الحساب ضمن `me/assigned_instagram_accounts` قبل قراءة الفيديوهات.
2. في لوحة مشروع Supabase، افتح **Edge Functions → Secrets** وضع الرمز باسم
   `INSTAGRAM_ACCESS_TOKEN`. لا تضعه في Expo أو مستودع المشروع أو المحادثة.
   صلاحية الرمز المختارة لهذا المشروع 60 يوماً. جدّد التفويض عبر Unified Login قبل انتهاء المهلة وحدّث السر في Supabase.
3. الدالة منشورة بالفعل. قبل أي نشر جديد، قارن المصدر وإعدادات الأسرار بالنسخة المنشورة واختبر في بيئة منفصلة.
   أمر النشر من مجلد `server` بعد تسجيل الدخول إلى Supabase CLI:

   ```sh
   npx supabase functions deploy instagram-reels --project-ref sflkswwqmtwrkvrgjvqm --no-verify-jwt
   ```

4. افتح `https://sflkswwqmtwrkvrgjvqm.supabase.co/functions/v1/instagram-reels` وتحقق من قائمة الفيديوهات.
   `503` يعني أن السر غير مضبوط، و`502` يعني فشل الاتصال أو التفويض أو عدم تطابق اسم الحساب.
5. في `expo/.env` أضف `EXPO_PUBLIC_INSTAGRAM_REELS=true` وأعد تشغيل Expo أو أعد بناء التطبيق المنشور.

الدالة عامة ولا تقبل اسم حساب من الزائر. تقرأ حتى 150 منشوراً حديثاً، بما فيها فيديوهات الألبومات،
وتحتفظ بالنتيجة في ذاكرة الدالة لخمس دقائق. عند فتح التبويب وأثناء عرضه يجدّد التطبيق القائمة
ولا يخزّن الفيديوهات أو روابط البث المؤقتة في قاعدة البيانات. تُدمج المقاطع مع المحتوى اليدوي
حسب رابط المنشور. عند غياب رابط الفيديو يظهر الغلاف مع رابط إنستغرام، وعند تعذر الاتصال يبقى
آخر محتوى متاح. لا يلزم تشغيل SQL أو إعادة زرع الكتالوج.

لاختبار معالجة المنشورات محلياً دون توكن، من `server` باستخدام Node 22.18 أو أحدث:
`node --test instagram-reels.test.mjs`.
