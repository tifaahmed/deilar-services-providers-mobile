# رفع تطبيق التاجر على Google Play و App Store

## أندرويد (من الجهاز ده)
```
export ANDROID_HOME=/home/tifaa/Android JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
# 1) زوّد android.versionCode في app.json  2) اكتب store/release-notes-{ar,en}.txt (≤450 حرف)
npm run aab        # بيفحص، يعمل prebuild نضيف، يبني، ويفحص الملف الناتج
```
الملف: `android/app/build/outputs/bundle/release/app-release.aab`. انسخه لـ `C:\Users\tifaa\Downloads` (مش `~/Downloads`) باسم `deilar-merchant-<version>-<code>.aab` ومعاه ملف الملاحظات، من غير ما تكتب فوق ملف موجود.
الرفع يدوي من Play Console. بعد ما ينجح: حدّث `store/uploaded.json`. أيقونة المتجر: `store/play-icon-512.png`. للتجربة على موبايل: `npm run apk` (على السيرفر الحقيقي). للتجربة على لابتوبك:
`npx expo prebuild -p android --clean` بعد `export ALLOW_HTTP=1 EXPO_PUBLIC_API_BASE_URL=http://<IP>:8004`، وبعدها `cd android && ./gradlew assembleRelease` (النسخة دي ما تترفعش).

**التوقيع:** `plugins/withReleaseSigning.js` بيقرا `DEILAR_UPLOAD_*` من `~/.gradle/gradle.properties`، والمفتاح `~/keystores/deilar-upload.jks`. المفتاح برا git: **خد منه نسخة احتياطية**، لو ضاع مش هتعرف ترفع تحديثات.

## آيفون (محتاج Mac أو EAS)
من Linux: `npx eas-cli@latest login` ثم `npx eas-cli@latest build -p ios --profile production` وبعدها `... submit -p ios`. EAS هو اللي بيزوّد رقم البناء. محتاج حساب Apple Developer. **لسه ما اتجربش.**

قبل الإرسال لـ Apple:
- حساب تجربة شغال (يوزر + رقم سري) في App Review Notes.
- رابط سياسة خصوصية، وإجابات App Privacy مطابقة لـ `ios.privacyManifests` (الاسم، الإيميل، التليفون، الصور؛ مربوطة بالمستخدم، من غير tracking).
- لو Apple سألت عن إنشاء الحسابات: الحسابات بيعملها صاحب المتجر لموظفينه، مفيش تسجيل عام.

## مشاكل حصلت في تطبيق ديلار — ما تتكررش
| المشكلة | الحماية هنا |
|---|---|
| عنوان `127.0.0.1` اتبنى جوه النسخة | `.env.production` + fallback بـ https + `check:release` بيفتح الملف ويتأكد |
| Gradle استخدم bundle قديم بعد تغيير `.env` | `npm run aab` بيعمل `prebuild --clean` كل مرة |
| نسخة موقّعة بمفتاح debug | `check:release` بيرفضها |
| `http` غير المشفر اتفعّل في نسخة المتجر (قرا `.env`) | بيتفعّل بـ `ALLOW_HTTP=1` بس + `check:release` بيقرا الـ manifest |
| `versionCode` مكرر | `store/uploaded.json` + `check:release` |
| ملاحظات الإصدار أطول من حد Play | `check:release` (≤450) |
| الأيقونة اتقصّت / فيها شفافية | `npm run icons` من `assets/source` + فحص |
| Apple 2.5.19: أذونات وبيانات من غير داعي | مفيش كاميرا ولا ميكروفون ولا جهات اتصال ولا تتبع. أي إذن جديد يتطلب وقت ضغط المستخدم بس ويتكتب في privacyManifests |
| Apple: الخصوصية مش مطابقة للتطبيق | حدّث السياسة وApp Privacy مع أي بيانات جديدة |
| شرايط بيضا فوق وتحت على أندرويد قديم | SafeArea من `Screen` بس؛ جرّب على جهاز قديم |
| الكيبورد بيغطي الخانة | `src/components/keyboard.tsx` لكل الخانات |
| فولدر `ios/` قديم باسم مشروع تاني | `android/` و`ios/` مش في git وبيتولدوا من `app.json` |

## لسه ما اتعملش
- تجربة على موبايل حقيقي (أندرويد وآيفون).
- R8 (تصغير الكود) مقفول لحد ما نسخة release تتجرب على جهاز.
- الدخول باليوزر نيم محتاج رفع تعديل الباك على السيرفر؛ الإيميل والتليفون مفيش عليهم التغيير ده.
- `supportsTablet: false`: لو عايز iPad شغّله قبل أول رفع، ومعاه صور iPad.
