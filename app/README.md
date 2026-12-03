# DomainScout Pro — Flutter Android App

A production-oriented Flutter client for the DomainScout Pro domain-flipping SaaS.
It consumes the v1 REST API documented in `../docs/API_CONTRACT.md`.

## Features

- **Single domain check** — flip score, tier, valuation, WHOIS / DNS / HTTP details,
  TLD availability, contact emails and a ready-to-send outreach pitch.
- **Bulk scanner** — paste hundreds of domains or raw text; `/extract` normalizes
  input, `/bulk` scans it, summary cards show the breakdown and results export to CSV.
- **Name generator** — keyword combinations with selectable TLDs, style and count;
  tap any suggestion to run a full check, or save it directly to the watchlist.
- **Watchlist** — favorites stored locally with `SharedPreferences`, available
  offline, with optional backend mirroring when an API key is configured.
- **Analytics** — trending TLDs / keywords and global stats rendered with simple
  dependency-free bar widgets.
- **Monetization** — affiliate actions (Register, Sedo, Trademark, copy email)
  use `url_launcher` with backend-provided links; AdMob banner / interstitial /
  rewarded helpers are safe no-ops while IDs are placeholders; a Pro comparison
  screen links to the backend checkout URL.
- **Arabic / English + RTL** — handwritten localization with runtime switching,
  persisted language and theme (system / light / dark).
- **Offline safe** — cached favorites and search history remain visible when the
  API is unreachable, with friendly error messages instead of crashes.

## Screenshots

> Screenshot placeholders — capture these after running the app:
>
| Dashboard | Domain report | Bulk scan | Generator |
| --- | --- | --- | --- |
| `docs/screenshots/01-home.png` | `docs/screenshots/02-check.png` | `docs/screenshots/03-bulk.png` | `docs/screenshots/04-generator.png` |
|
| Watchlist | Analytics | Pro | Settings |
| `docs/screenshots/05-watchlist.png` | `docs/screenshots/06-analytics.png` | `docs/screenshots/07-premium.png` | `docs/screenshots/08-settings.png` |

No binary image assets are bundled; the UI uses `Icon` widgets and gradients.

## Build instructions

Requires Flutter 3.22+ (Dart SDK >= 3.0) and Android SDK 35.

```bash
cd app
flutter pub get
flutter analyze
flutter test                       # optional
flutter build apk --release        # output: build/app/outputs/flutter-apk/app-release.apk
flutter build appbundle --release  # output: build/app/outputs/bundle/release/app-release.aab
```

For a debug run against the emulator backend:

```bash
flutter run
```

## Configuration

All configurable values live in `lib/config.dart`:

| Constant | Purpose |
| --- | --- |
| `apiBaseUrl` | Backend URL. Default `http://10.0.2.2:8000/api/v1` (Android emulator). For a physical device use your LAN IP; for production use `https://…`. |
| `affiliateTag` | Replace `YOURTAG` with your Namecheap / Sedo affiliate tag. |
| `adMobAppId`, `adMob*UnitId` | Replace the empty placeholders with real AdMob IDs. Empty = ads fully disabled. |
| `subscribeFallbackUrl` | Fallback checkout link when `/subscribe` is unavailable. |
| `privacyPolicyUrl`, `termsUrl`, `supportEmail` | Store-listing and Settings links. |

Also update `android/app/src/main/AndroidManifest.xml` with the real AdMob
`APPLICATION_ID` meta-data value, and set `android:usesCleartextTraffic="false"`
once you switch to HTTPS.

To create a signed release build, put your keystore at `android/app/upload-keystore.jks`
and create `android/key.properties`:

```properties
storePassword=<password>
keyPassword=<password>
keyAlias=upload
storeFile=upload-keystore.jks
```

## Google Play publishing checklist

1. **Signing key** — generate an upload keystore with `keytool -genkey -v -keystore
   android/app/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias
   upload`; store it and `key.properties` outside source control; keep the same key
   for every update.
2. **Versioning** — increment `versionCode` and `versionName` in
   `android/app/build.gradle` (and `version:` in `pubspec.yaml`) for every release.
3. **Target API level** — `targetSdkVersion 35` is set; check Google Play's current
   target-API deadline and update if needed.
4. **Backend HTTPS** — point `apiBaseUrl` at an HTTPS production endpoint, disable
   cleartext traffic, and restrict `ALLOWED_ORIGINS` / API keys server-side.
5. **AdMob** — create an AdMob app and ad units, insert real IDs, complete the
   payment profile, and avoid testing with live ads.
6. **Store listing** — app name "DomainScout Pro", short and full descriptions,
   feature graphic, phone screenshots (the table above), category *Business* /
   *Finance*, contact email, and a promotional video if available.
7. **Privacy policy** — publish a URL explaining what data is collected (API key,
   feedback email, favorites/history stored locally, ad identifiers) and link it
   in the store listing and the app.
8. **Data safety** — declare local storage of favorites/history, optional API key
   in secure storage, feedback transmitted to the backend, and ads / identifiers.
9. **App access** — if any feature requires credentials, provide a demo API key
   and instructions in the store listing's app-access section.
10. **Content rating** — complete the questionnaire (likely "Everyone").
11. **Build and test** — run `flutter build appbundle --release`; upload the AAB
    to the Play Console, create an internal testing release, install via Play and
    smoke-test check, bulk, generator, watchlist, analytics, AR/RTL, dark mode,
    ads and checkout.
12. **Release** — after internal testing (and a closed test if required for a new
    account), promote to production, review the rollout, and monitor crashes,
    ANRs and Play vitals.
13. **In-app purchases** — if using Play Billing for Pro, create the subscription
    product in Play Console and integrate `in_app_purchase`; the current backend
    `/subscribe` flow uses an external checkout URL.

## Project structure

```
lib/
  main.dart                 app entry, providers, routes, RTL MaterialApp
  config.dart               backend URL, affiliate, AdMob, quotas
  models/                   DomainResult, BulkResponse, Suggestion, API responses
  services/                 ApiService, StorageService, AdMobService
  providers/                AppProvider, DomainProvider
  l10n/                     AppLocalizations + EN/AR string tables
  theme/                    Material 3 light/dark themes
  widgets/                  score badge, status chip, domain card, ad banner,
                            empty/loading states, switches, main shell
  screens/                  splash, home, check, bulk, generator, watchlist,
                            analytics, premium, settings
```
