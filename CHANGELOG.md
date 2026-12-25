# سجل التغييرات — سكينة

## النسخة ١.١ — إضافات ما قبل النشر (٢٥ ديسمبر ٢٠٢٦)

### ١) وسوم معاينة الرابط (Open Graph و Twitter)

- **الملف:** `index.html`، داخل `<head>` بعد سطر `description`.
- **ما أُضيف:** `og:title` و`og:description` و`og:type` و`og:url` و`og:image` و`og:image:alt` و`og:image:width` و`og:image:height` و`og:site_name` و`og:locale`، ثم `twitter:card` (summary_large_image) و`twitter:title` و`twitter:description` و`twitter:image` و`twitter:image:alt`.
- كل الروابط مطلقة إلى الموقع المنشور: `https://hallaoui777.github.io/sakina/`، والصورة `https://hallaoui777.github.io/sakina/icons/icon-512.png` (٥١٢×٥١٢، موجودة في المستودع).

### ٢) زر المشاركة

- **الموضع:** زر `#share-door` أسفل شاشة الباب، تنسيقه `.door-share` في `assets/style.css`، ومنطقه `shareApp()` في `assets/app.js`.
- **السلوك:** `navigator.share` بالعنوان والوصف والرابط إن توفّر، وإلا نسخ الرابط إلى الحافظة عبر `navigator.clipboard.writeText`، وإلا `textarea` مع `execCommand('copy')`، مع إشعار قصير `.toast` أسفل الشاشة.
- **ملاحظة:** النسخ إلى الحافظة يحتاج سياقاً آمناً (https أو localhost)؛ على GitHub Pages يعمل.

### ٣) التحكم بحجم الخط

- **الأزرار:** `#fs-down` (أ−) و`#fs-up` (أ+) أسفل شاشة المسار في `index.html`، وتنسيقهما `.font-btn` في `assets/style.css`.
- **أربع درجات:** `1` و`1.14` و`1.28` و`1.42` عبر متغيّر CSS اسمه `--fs` في `:root`، ويُطبَّق على `.dhikr` و`.dhikr.long` و`.sheet-text` و`.src-virtue`.
- **الحفظ:** يُخزَّن في `localStorage` بمفتاح `sakina.fs` ويُستعاد عند الفتح عبر `applyFs()`.
- **الحدود:** الزر يتعطّل عند أقصى درجة أو أدناها، والنص الطويل يتمرّر داخل شاشته بدل أن يكسر التخطيط.
- **لا يحتسب لمسة:** ضغطة الزر لا تُحسب ذكراً (تحقّق من `.font-btn` داخل معالجات اللمس في `app.js`)، والأزرار تختفي أثناء فتح ورقة المصدر.

### ٤) إغلاق ورقة المصدر بلمسة خارجها

- **المشكلة:** كانت الورقة تُغلق على `click` فقط. إذا انزلق الإصبع قليلاً أثناء اللمسة (وهو الشائع على الهاتف) يُلغي المتصفح اللمسة ولا يولّد `click`، فتبقى الورقة مفتوحة.
- **الحل:** `onOutsideTap()` في `assets/app.js` تُغلق الورقة عند `pointerup` وعند `touchend`، وتتجاهل أي لمسة داخل الورقة نفسها.
- **لم يتغيّر:** اللمس المطوّل لفتح الورقة، والسحب للتنقل، ولمسة العدّ.

### ٥) العمل بلا إنترنت

- رُفع اسم الكاش في `sw.js` من `sakina-v2` إلى `sakina-v4` ليستلم المتصفح الملفات الجديدة.

### ما لم يتغيّر

- نصوص الأذكار الثلاثة عشر، وأرقامها، وتخريجها، ورابط الباب على sunnah.com: لا تعديل.
- لا تنبيهات، ولا حسابات، ولا إحصاءات، ولا أي طلب خارج الشبكة.

### الملفات

```
index.html            وسوم OG وTwitter، زر مشاركة الباب، زرّا حجم الخط
assets/style.css      .door-share و.font-btn و.toast ومتغيّر --fs
assets/app.js         shareApp() وtoast() وapplyFs() وonOutsideTap()
sw.js                 رفع نسخة الكاش إلى sakina-v4
README.md             قسم المشاركة وحجم الخط
CHANGELOG.md          هذا الملف
```
