# تفعيل الدفع عبر FIB — دليل التفعيل الكامل

البنية جاهزة بالكامل وتنتظر مفاتيح التاجر فقط. هذه خطوات التفعيل عند وصولها:

## 1. الحصول على المفاتيح من بنك الأول

1. سجّل في بيئة الاختبار (sandbox) من https://fib.iq/integrations/web-payments/
2. جرّب الإنشاء والدفع في بيئة الاختبار
3. عند الجاهزية املأ **FIB Integration Request Form** لتحصل على `client_id` و `client_secret` للإنتاج

## 2. نشر الدالتين (مرة واحدة)

```bash
npx supabase functions deploy fib-payment --project-ref sflkswwqmtwrkvrgjvqm
npx supabase functions deploy fib-callback --project-ref sflkswwqmtwrkvrgjvqm
```

(يتطلب `SUPABASE_ACCESS_TOKEN` — personal access token من لوحة Supabase)

## 3. حقن الأسرار

```bash
npx supabase secrets set \
  FIB_CLIENT_ID=<من البنك> \
  FIB_CLIENT_SECRET=<من البنك> \
  FIB_BASE_URL=https://fib.prod.fib.iq \
  --project-ref sflkswwqmtwrkvrgjvqm
```

للاختبار أولاً استخدم `https://fib.stage.fib.iq` ثم بدّلها للإنتاج.

## 4. تفعيل الزر في التطبيق

في `expo/app/checkout.tsx` الخيار ظاهر لكنه معطّل بصرياً. عند التفعيل:
- اجعل خيار FIB قابلاً للضغط
- بعد نجاح `submitOrder` بطريقة fib، استدعِ الدالة:

```
POST <SUPABASE_URL>/functions/v1/fib-payment
{ "action": "create", "order": <orderId> }
```

- الاستجابة تحوي `qrCode` (صورة base64 جاهزة للعرض)، `readableCode` (كود يدوي)، `appLink` (يفتح تطبيق FIB مباشرة على شاشة الدفع)، `validUntil`
- اعرضها في شاشة "أكمل الدفع" مع زر تحقق يستدعي `{ "action": "status", "order": <orderId> }`
- عند `paid` الشاشة تتحول لصفحة الشكر — والزبون يتلقى إشعارات التتبع كالمعتاد

## ما يحدث تلقائياً بعد التفعيل

- الزبون يدفع في تطبيق FIB → FIB ينادي `fib-callback` فوراً → الطلب يتحول `paid` في نفس اللحظة
- الأدمن يرى حالة الدفع في بطاقة الطلب (مدفوع/بانتظار/فشل) ولا يحتاج أي تحقق يدوي
- الاستعلام اليدوي من التطبيق (`status`) يتحقق من FIB مباشرة ويطوّع النتيجة في الطلب — فلا يضيع دفع حتى لو فشل الـwebhook
- مبالغ الدفع تُقرأ من الطلب نفسه سيرفرياً — العميل لا يستطيع تمرير مبلغ مختلف

## ملاحظات أمان

- `client_secret` لا يظهر أبداً خارج أسرار الدالة الحافة — لا في التطبيق ولا في git
- تأكيد `paid` يتطلب إعادة استعلام FIB نفسها، فلا يمكن تزوير webhook بدفع وهمي
- `paymentId` نفسه سر مشترك بين المتجر وFIB — لا يمكن تخمينه
