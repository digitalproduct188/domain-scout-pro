import 'package:flutter/material.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import '../config.dart';

/// AdMob wrapper. Every method is a safe no-op while ad unit IDs are empty,
/// so a fresh checkout builds and runs without any AdMob account setup.
class AdMobService {
  AdMobService._internal();
  static final AdMobService instance = AdMobService._internal();

  bool _initialized = false;
  InterstitialAd? _interstitialAd;
  RewardedAd? _rewardedAd;

  bool get adsEnabled =>
      adMobAppId.isNotEmpty ||
      adMobBannerUnitId.isNotEmpty ||
      adMobInterstitialUnitId.isNotEmpty ||
      adMobRewardedUnitId.isNotEmpty;

  Future<void> initialize() async {
    if (_initialized) return;
    if (!adsEnabled) return;
    try {
      await MobileAds.instance.initialize();
      _initialized = true;
    } catch (_) {
      // Ads are optional; never block the app if initialization fails.
    }
  }

  /// Loads and immediately shows an interstitial. Safe to call on every
  /// "result ready" event — it silently skips when no ad unit is configured.
  Future<void> showInterstitial() async {
    if (adMobInterstitialUnitId.isEmpty) return;
    await initialize();
    try {
      if (_interstitialAd != null) {
        await _interstitialAd!.show();
        _interstitialAd = null;
        _loadNextInterstitial();
        return;
      }
      await InterstitialAd.load(
        adUnitId: adMobInterstitialUnitId,
        request: const AdRequest(),
        adLoadCallback: InterstitialAdLoadCallback(
          onAdLoaded: (InterstitialAd ad) {
            _interstitialAd = ad;
            ad.show().catchError((Object _) {});
            _interstitialAd = null;
            _loadNextInterstitial();
          },
          onAdFailedToLoad: (LoadAdError error) {
            // No fill / offline: ads are optional.
          },
        ),
      );
    } catch (_) {
      // No fill / no network: ignore.
    }
  }

  /// Rewarded ad helper. [onReward] runs when the user earns the reward.
  Future<void> showRewarded({VoidCallback? onReward}) async {
    if (adMobRewardedUnitId.isEmpty) return;
    await initialize();
    try {
      await RewardedAd.load(
        adUnitId: adMobRewardedUnitId,
        request: const AdRequest(),
        rewardedAdLoadCallback: RewardedAdLoadCallback(
          onAdLoaded: (RewardedAd ad) {
            _rewardedAd = ad;
            ad.show(onUserEarnedReward: (_, __) {
              onReward?.call();
            }).catchError((Object _) {});
            _rewardedAd = null;
          },
          onAdFailedToLoad: (LoadAdError error) {
            // Rewarded ads are optional; no reward is granted.
          },
        ),
      );
    } catch (_) {
      // If ads are unavailable, grant nothing and continue quietly.
    }
  }

  Future<void> _loadNextInterstitial() async {
    if (adMobInterstitialUnitId.isEmpty) return;
    try {
      await InterstitialAd.load(
        adUnitId: adMobInterstitialUnitId,
        request: const AdRequest(),
        adLoadCallback: InterstitialAdLoadCallback(
          onAdLoaded: (InterstitialAd ad) => _interstitialAd = ad,
          onAdFailedToLoad: (LoadAdError error) {
            // Ignore preload failures.
          },
        ),
      );
    } catch (_) {
      // Ignore preload failures.
    }
  }

  void dispose() {
    _interstitialAd?.dispose();
    _rewardedAd?.dispose();
    _interstitialAd = null;
    _rewardedAd = null;
  }
}

/// A self-managing banner ad widget. Renders nothing when the placeholder ID
/// is empty or the ad fails to load, so layouts never show an empty ad box.
class AdBannerWidget extends StatefulWidget {
  const AdBannerWidget({super.key});

  @override
  State<AdBannerWidget> createState() => _AdBannerWidgetState();
}

class _AdBannerWidgetState extends State<AdBannerWidget> {
  BannerAd? _bannerAd;
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _loadAd();
  }

  Future<void> _loadAd() async {
    if (adMobBannerUnitId.isEmpty) return;
    await AdMobService.instance.initialize();
    if (!mounted) return;

    final banner = BannerAd(
      adUnitId: adMobBannerUnitId,
      size: AdSize.banner,
      request: const AdRequest(),
      listener: BannerAdListener(
        onAdLoaded: (_) {
          if (mounted) setState(() => _loaded = true);
        },
        onAdFailedToLoad: (ad, _) {
          ad.dispose();
        },
      ),
    );
    await banner.load();
    if (!mounted) {
      banner.dispose();
      return;
    }
    if (!_loaded) {
      banner.dispose();
      return;
    }
    setState(() => _bannerAd = banner);
  }

  @override
  void dispose() {
    _bannerAd?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ad = _bannerAd;
    if (ad == null || !_loaded) return const SizedBox.shrink();
    return SizedBox(
      width: ad.size.width.toDouble(),
      height: ad.size.height.toDouble(),
      child: AdWidget(ad: ad),
    );
  }
}
