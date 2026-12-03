import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../providers/app_provider.dart';
import '../services/admob_service.dart';

/// Ad banner wrapper. Renders nothing when AdMob IDs are placeholders,
/// keeping the layout clean in development and in the no-ads (Pro) mode.
class AdBanner extends StatelessWidget {
  const AdBanner({super.key, this.hideForPro = false});

  final bool hideForPro;

  @override
  Widget build(BuildContext context) {
    if (adMobBannerUnitId.isEmpty) return const SizedBox.shrink();
    // Pro users (including the local test switch) get an ad-free experience.
    if (hideForPro || context.watch<AppProvider>().isPro) {
      return const SizedBox.shrink();
    }
    return const Center(child: AdBannerWidget());
  }
}
