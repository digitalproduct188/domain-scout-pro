# 🛠️ بناء التطبيق مباشرة على جهاز أندرويد (aarch64)

تم تثبيت أدوات البناء بنجاح على هذا الجهاز. هذا التوثيق يشرح كيفية إعادة البناء لاحقاً.

## الأدوات المثبّتة

| الأداة | الإصدار | المسار |
|---|---|---|
| Flutter SDK (بنية arm64 غير رسمية) | 3.47.8 / Dart 3.13.7 | `$HOME/toolchains/flutter` |
| OpenJDK | 17 | `$PREFIX/lib/jvm/java-17-openjdk` |
| Android SDK + Build Tools + platforms 34/35 | 35.0.0 | `$PREFIX/opt/android-sdk` |

> مصادر البُنى:
> - Flutter: `nullij/flutter-sdk-android-arm64` (إصدار `flutter-3.47.8-android-arm64-r1`)
> - Android SDK: `mumumusuc/termux-android-sdk` (حزمة `android-sdk_35.0.0_aarch64.deb`)
> تحميل ملفات GitHub الكبيرة تم عبر مرآة `gh-proxy.com` لأن البروكسي المباشر أعاد 502.

## بيئة البناء (نُسخ في كل مرة)

```bash
export FLUTTER_ROOT="$HOME/toolchains/flutter"
export PATH="$FLUTTER_ROOT/bin:$PATH"
export JAVA_HOME="/data/data/com.termux/files/usr/lib/jvm/java-17-openjdk"
export ANDROID_HOME="/data/data/com.termux/files/usr/opt/android-sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

## لماذا نبني من `$HOME` وليس من مجلد المشروع الأصلي؟

مجلد `/storage/emulated/0/...` (بطاقة الذاكرة) **noexec**: لا يمكن تنفيذ `android/gradlew` منه.
لذلك يُنسخ المشروع إلى `$HOME/build/DomainScoutPro/app` قبل البناء، وتُعدل سطر الـ shebang في `android/gradlew` ليشير إلى:

```bash
#!/data/data/com.termux/files/usr/bin/bash
```

كذلك أُضيف إلى **`$HOME/.gradle/gradle.properties`** (خاص بالجهاز، غير مرفوع):

```properties
android.aapt2FromMavenOverride=/data/data/com.termux/files/usr/opt/android-sdk/build-tools/35.0.0/aapt2
```

(لأن AGP يحمّل افتراضياً نسخة aapt2 الخاصة بـ x86_64، بينما جهازنا aarch64.)

ثُبّت NDK 28.2.13676358 يدوياً من `android-ndk-r28c-linux.zip` (722MB)
إلى `$PREFIX/opt/android-sdk/ndk/28.2.13676358`، لأن تنزيله عبر `sdkmanager`
من Java كان يفشل بسبب البروكسي.

كما جرى تعديل shebang في سكربتات `$PREFIX/opt/android-sdk/cmdline-tools/*/bin/*`
من `#!/usr/bin/env sh` إلى `#!/data/data/com.termux/files/usr/bin/sh` حتى يتمكن
Gradle من تشغيل `sdkmanager` على هذا الجهاز.

ورُفعت نسخة Gradle في `android/gradle/wrapper/gradle-wrapper.properties` إلى **8.14**
ورُفع AGP إلى **8.11.1** وKotlin إلى **2.2.20** في `android/build.gradle`
و`android/settings.gradle`، لأن Flutter 3.47 يطلب هذه الحدود الدنيا.

وأُضيف `--no-tree-shake-icons` إلى أمر البناء لأن أداة `font-subset` التي يجلبها
Flutter (نسخة glibc) لا تعمل مع linker الأندرويد.

وُضعت تبعيات محرك Flutter ومشاريع الإضافات صراحةً في `android/app/build.gradle`
(`io.flutter:flutter_embedding_release` و`*_release` لكل معمارية،
و`implementation project(':<plugin>')` لكل إضافة) لأن آلية `api` الخاصة بـ
Flutter لا تعمل في هذه البنية، مما كان يسبب أخطاء `FlutterActivity` و`GeneratedPluginRegistrant`.

كذلك يجب أن يبقى بلوك `plugins` في أعلى `android/settings.gradle` (خارج
`pluginManagement`) ويحتوي `id "dev.flutter.flutter-plugin-loader"`، لأنه هو الذي
يضمّن مشاريع الإضافات (`include ":flutter_secure_storage"` … إلخ). وجوده داخل
`pluginManagement` فقط لا يطبّقه، فيفشل البناء بـ
`Project with path ':flutter_secure_storage' could not be found`.

استثناء واحد: `path_provider_android` إصدار 2.3.x صار **Dart-only** (يستخدم JNI
بلا مجلد `android/`)، لذلك لا يجب إضافة `implementation project(':path_provider_android')`
وإلا فشل البناء بـ `Project with path ':path_provider_android' could not be found`.

كذلك بعض الإضافات الحديثة (`shared_preferences_android` 2.5.x و`url_launcher_android`
6.3.30+) تأتي بسكربت **Kotlin DSL** يستخدم `kotlin { compilerOptions { … } }` دون
تطبيق إضافة Kotlin، فيفشل التقييم بـ:

```
Unresolved reference: kotlin / compilerOptions / jvmTarget
```

الحل: يطبّق `android/build.gradle` إضافة Kotlin مسبقاً على كل مشروع سكربته
`build.gradle.kts` ويستخدم `com.android.library`، قبل ترجمة السكربت.

كذلك أوقفت البناء طويلاً بعد اكتشاف أنه ينتظر `sdkmanager` لتنزيل
**Android SDK Platform 33** (مجلد `platforms/android-33` كان يحتوي على `.installer`
فقط). ثُبّت المنصة يدوياً من `platform-33_r02.zip` من `dl.google.com`،
وأُضيف السطر `platforms;android-33` إلى `$ANDROID_HOME/.knownPackages`.
ونُفّذ الأمر نفسه للمنصة **36** (`platform-36_r02.zip`) لأن إضافتي
`shared_preferences_android` و`url_launcher_android` تطلبان SDK 36.

ولمنع أي انتظار شبكي لاحق، أُضيفت إلى **`$HOME/.gradle/gradle.properties`**:

```properties
org.gradle.offline=true
android.builder.sdkDownload=false
cmake.dir=/data/data/com.termux/files/usr/opt/android-sdk/cmake/3.22.1
```

> ⚠️ هذه الأسطر الخاصة بالهاتف **لا تُرفع إلى GitHub**: `app/android/gradle.properties`
> المرفوع نظيف، لأن `org.gradle.offline=true` و`aapt2FromMavenOverride` (مسار Termux)
> يمنعان بناء GitHub Actions. ضعها في `$HOME/.gradle/gradle.properties` فقط.

وهناك CMake 3.30.5 (ARM64) مثبت في `$ANDROID_HOME/cmake`، لكن AGP يطلب
المسار `cmake/3.22.1/bin/cmake`، فأُنشئ رابط رمزي:
`ln -sfn $ANDROID_HOME/cmake $ANDROID_HOME/cmake/3.22.1`.
ورُفع `compileSdk`/`targetSdk` إلى 36 لأن إضافتي `shared_preferences_android`
و`url_launcher_android` تشترطان SDK 36.

وأخيراً فشل بناء إضافة `jni` (التي تجلبها `path_provider_android` عبر
`share_plus_platform_interface`) لأن NDK المثبت x86_64 لا يمكنه تشغيل clang على
هذا الجهاز ARM64. بما أن التطبيق لا يستخدم `path_provider`، شُذفت الإضافات
`jni`/`jni_flutter`/`path_provider_android` من `.flutter-plugins-dependencies`
في نسخة البناء، ويُبنى بـ `flutter build apk --no-pub` حتى لا تُعاد إضافتها.

ولتجنّب تنزيل إصدارات AGP/Kotlin الخاصة بكل إضافة عبر البروكسي، يوحّد
`scripts/patch_pub_cache_versions.py` كل تصريحات `classpath` في pub cache إلى
AGP 8.11.1 وKotlin 2.2.20 (النسخ المخزّنة محلياً والمستخدمة في المشروع).

بسبب 502 من البروكسي عند تنزيل Gradle من Java، نُزّل `gradle-8.14-bin.zip` يدوياً
إلى `$HOME/toolchains/`.

> **مهم:** الملف المرفوع إلى GitHub يستخدم عنوان Gradle العام
> (`https\://services.gradle.org/distributions/gradle-8.14-bin.zip`) لأن GitHub
> Actions لا يرى ملفات الهاتف. للبناء محلياً على الهاتف فقط، عدّل
> `app/android/gradle/wrapper/gradle-wrapper.properties` مؤقتاً إلى:
>
> ```properties
> distributionUrl=file\:///data/data/com.opencode.android/files/home/toolchains/gradle-8.14-bin.zip
> ```
>
> ولا تعمل له commit (أو استخدم `git update-index --skip-worktree` على الملف).

Java لا يقرأ متغيرات `http_proxy` تلقائياً، لذلك يجب تمرير البروكسي إلى JVM أثناء البناء:

```bash
export JAVA_TOOL_OPTIONS="-Dhttp.proxyHost=127.0.0.1 -Dhttp.proxyPort=32845 \
  -Dhttps.proxyHost=127.0.0.1 -Dhttps.proxyPort=32845"
```
(استبدل المنفذ بمنفذ البروكسي الفعلي في بيئة العمل.)

## أمر البناء

```bash
cd "$HOME/build/DomainScoutPro/app"
flutter build apk --release --split-per-abi
```

النتائج في `build/app/outputs/flutter-apk/` ثم تُنسخ إلى مجلد المشروع الأصلي.

## ملاحظات

- `flutter doctor` يحذّر أن Flutter 3.47 يفضّل SDK 36، لكن البناء يعمل مع SDK 35 لأن المشروع يثبّت `compileSdk 35` وAGP 8.5.2.
- تعديلات `pubspec.yaml`: رفعت `intl` إلى `^0.20.3` (متطلب `flutter_localizations` في Flutter 3.47).
- إصلاحات توافقية مع `google_mobile_ads 4.0.0` (وسطاء التحميل الجدد).
- روابط الأفلييت/السيرفر تُمرر عبر `--dart-define` كما في `build_apk.sh`.
