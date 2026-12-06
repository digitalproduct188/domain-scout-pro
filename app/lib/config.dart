/// Central, compile-time configuration for DomainScout Pro.
///
/// Everything that differs between development and production lives here so
/// that you only need to edit this single file before publishing.

/// Backend base URL.
///
/// `10.0.2.2` is the special alias for the host machine from the Android
/// emulator. To use a physical device, replace it with your computer's LAN
/// address (for example `http://192.168.1.10:8000/api/v1`).
///
/// PRODUCTION: pass your HTTPS server at build time instead of editing this file:
///   flutter build apk --release \
///     --dart-define=API_BASE_URL=https://api.yourdomain.com/api/v1
/// Or set the GitHub repository secret API_BASE_URL (see .github/workflows/build-apk.yml).
const String apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  // Production backend (Render free tier). `10.0.2.2` is the emulator alias
  // for the host machine; pass --dart-define=API_BASE_URL to override.
  defaultValue: 'https://domainscout-api.onrender.com/api/v1',
);

/// Affiliate tag appended by the backend to register / market links.
/// Replace `YOURTAG` with your Namecheap/Sedo affiliate username, or pass
/// --dart-define=AFFILIATE_TAG=yourtag at build time.
const String affiliateTag = String.fromEnvironment(
  'AFFILIATE_TAG',
  defaultValue: 'YOURTAG',
);

/// AdMob app ID. Replace with the real ID from your AdMob account.
/// Leave empty to completely disable ads (the app is a safe no-op).
const String adMobAppId = ''; // e.g. ca-app-pub-1234567890123456~1234567890

/// Ad unit IDs. All are placeholders; empty string == ads disabled.
const String adMobBannerUnitId =
    ''; // e.g. ca-app-pub-1234567890123456/1234567890
const String adMobInterstitialUnitId = '';
const String adMobRewardedUnitId = '';

/// Test device IDs used while debugging (AdMob test ads).
const List<String> adMobTestDeviceIds = <String>[];

/// Public app version shown in Settings / About.
const String appVersion = '2.1.0';

/// Free / Pro daily quotas shown in the Premium comparison screen.
/// The backend is authoritative; these are for display only.
const int freeDailyQuota = 100;
const int proDailyQuota = 1000;

/// Fallback URL used when the backend has no checkout configured yet.
/// Points at the public pricing section (billing is not live).
const String subscribeFallbackUrl =
    'https://domain-scout-pro.digitalproduct188.workers.dev/#pricing';

/// Privacy policy URL used in Settings and required by Google Play.
/// Matching page: website/privacy.html
const String privacyPolicyUrl = 'https://domain-scout-pro.digitalproduct188.workers.dev/privacy.html';

/// Terms of service URL — matching page: website/terms.html
const String termsUrl = 'https://domain-scout-pro.digitalproduct188.workers.dev/terms.html';

/// Support email used for feedback / store listing.
const String supportEmail = 'kamilorig@gmail.com';

/// Enables the local "Pro test mode" switch in Settings.
///
/// Defaults to `false`: a release build must never unlock Pro for free.
/// Enable it explicitly for local testing with:
///   --dart-define=ENABLE_PRO_TEST=true
const bool enableProTestMode =
    bool.fromEnvironment('ENABLE_PRO_TEST', defaultValue: false);

/// HTTP timeout for a single API call.
///
/// Render's free tier can take up to ~60 seconds to wake up after idling, so
/// the timeout is generous enough to survive a cold start.
const Duration apiTimeout = Duration(seconds: 75);
