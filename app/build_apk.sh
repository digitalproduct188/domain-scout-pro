#!/usr/bin/env bash
# بناء ملف APK جاهز للتثبيت — يعمل على كمبيوتر فيه Flutter SDK + Android SDK.
# الاستخدام:
#   chmod +x build_apk.sh
#   ./build_apk.sh https://api.yourdomain.com/api/v1 YOURTAG [true|false]
#
# الوسيط الثالث اختياري: تفعيل وضع اختبار Pro (افتراضياً true).
set -euo pipefail

API_BASE="${1:-http://10.0.2.2:8000/api/v1}"
AFFILIATE="${2:-YOURTAG}"
PRO_TEST="${3:-true}"

echo "==> API_BASE_URL  : $API_BASE"
echo "==> AFFILIATE_TAG : $AFFILIATE"
echo "==> ENABLE_PRO_TEST: $PRO_TEST"
echo

cd "$(dirname "$0")"

flutter clean
flutter pub get

# APK منفصل لكل معمارية (أصغر حجماً) + APK شامل (للجميع)
flutter build apk --release --split-per-abi \
  --dart-define=API_BASE_URL="$API_BASE" \
  --dart-define=AFFILIATE_TAG="$AFFILIATE" \
  --dart-define=ENABLE_PRO_TEST="$PRO_TEST"

flutter build apk --release \
  --dart-define=API_BASE_URL="$API_BASE" \
  --dart-define=AFFILIATE_TAG="$AFFILIATE" \
  --dart-define=ENABLE_PRO_TEST="$PRO_TEST"

# نسخة Google Play (AAB)
flutter build appbundle --release \
  --dart-define=API_BASE_URL="$API_BASE" \
  --dart-define=AFFILIATE_TAG="$AFFILIATE" \
  --dart-define=ENABLE_PRO_TEST="$PRO_TEST"

OUT="build/app/outputs"
echo
echo "✅ تم البناء. الملفات جاهزة:"
echo "   $OUT/flutter-apk/app-arm64-v8a-release.apk   ← الأفضل لمعظم الهواتف"
echo "   $OUT/flutter-apk/app-armeabi-v7a-release.apk"
echo "   $OUT/flutter-apk/app-x86_64-release.apk"
echo "   $OUT/flutter-apk/app-release.apk             ← يعمل على كل المعماريات"
echo "   $OUT/bundle/release/app-release.aab          ← للرفع على Google Play"
echo
echo "لتحميل ملف على الهاتف: انسخ الـ APK إلى الهاتف وافتحه، أو:"
echo "   adb install $OUT/flutter-apk/app-arm64-v8a-release.apk"
