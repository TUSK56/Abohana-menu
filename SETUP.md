# موقع أبو هنا + لوحة المنيو  —  Abu Hana website + menu admin

## الملفات  The files
| الملف | ايه هو |
|---|---|
| `index.html` | صفحة العملاء (الطلب). بتقرا المنيو من `menu.json` |
| `menu.json` | المنيو. لوحة التحكم بتغيره لما تضغط نشر |
| `tusk-panel-8k2q/` | لوحة التحكم المخفية: `https://موقعك/tusk-panel-8k2q/` |
| `api/login.js`, `api/publish.js`, `api/_auth.js` | الدخول والنشر (بيشتغلوا على Vercel) |
| `vercel.json`, `package.json` | اعدادات Vercel |

ملف `VERCEL_SETTINGS - do not upload.txt` (فى الفولدر اللى فوق) **ما يترفعش على GitHub**.

## مرة واحدة: التجهيز  One-time setup
1. **ارفع الملفات** دى كلها على مستودع GitHub بتاع الموقع (مكان `index.html` القديم): `index.html`, `menu.json`, `vercel.json`, `package.json`, فولدر `api`, فولدر `tusk-panel-8k2q`.
2. **اعمل مفتاح GitHub** (علشان اللوحة تحفظ المنيو):
   GitHub > الصورة فوق > Settings > Developer settings > Personal access tokens > **Fine-grained tokens** > Generate new token.
   - Repository access: **Only select repositories** واختار مستودع الموقع بس.
   - Permissions > Repository permissions > **Contents: Read and write**.
   - Generate، وانسخ المفتاح (بيظهر مرة واحدة).
3. **فى Vercel**: المشروع > Settings > **Environment Variables**، ضيف كل سطر من ملف `VERCEL_SETTINGS`:
   `ADMIN_USER`, `ADMIN_SALT`, `ADMIN_PASS_HASH`, `SESSION_SECRET`، و:
   - `GITHUB_TOKEN` = المفتاح من خطوة 2
   - `GITHUB_REPO` = اسمك/اسم المستودع، مثال `ahmed/abu-hana`
   - `GITHUB_BRANCH` = `main` (او اسم الفرع بتاعك)
   - `MENU_FILE` = `menu.json` (لو الموقع جوه فولدر فى المستودع: `اسم-الفولدر/menu.json`)
4. Vercel > Deployments > آخر واحد > **Redeploy** (علشان ياخد الاعدادات).

## كل يوم: تعديل المنيو  Editing the menu
1. افتح `https://موقعك/tusk-panel-8k2q/`، اكتب **TUSK** وكلمة السر.
2. اختار **سفرى وتوصيل** او **الصالة**، ثم المجموعة.
3. **+ صنف جديد**: اختار المجموعة (الفولدر)، الاسم بالعربى، الاسم بالانجليزى، الاحجام والاسعار، ومكونات العرض (للعروض). ▲ ▼ للترتيب، تعديل، حذف.
4. التعديلات بتتحفظ على الجهاز لحد ما تنشر. اضغط **معاينة** تشوف المنيو زى العميل بالظبط.
5. **نشر المنيو** > ايوه: بيظهر لكل العملاء خلال دقيقة تقريبا. كل منيو قديم بيفضل فى تاريخ GitHub.

## English, short
Upload the files to the site's GitHub repository. Make a fine-grained GitHub token for that repository only, with Contents read and write. In Vercel > Settings > Environment Variables add the lines of `VERCEL_SETTINGS` plus `GITHUB_TOKEN`, `GITHUB_REPO` (owner/name), `GITHUB_BRANCH`, `MENU_FILE`, then Redeploy. The admin page is `/tusk-panel-8k2q/`; Publish commits `menu.json`, and Vercel redeploys it in about a minute.

To change the password later: make a new `ADMIN_PASS_HASH` = sha256 of `ADMIN_SALT:new password` (ask for it), change it in Vercel and Redeploy.
