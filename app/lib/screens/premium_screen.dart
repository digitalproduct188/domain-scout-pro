import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../l10n/app_localizations.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../theme/app_theme.dart';
import '../utils/url_helper.dart';

/// Free vs Pro comparison and checkout entry point.
class PremiumScreen extends StatefulWidget {
  const PremiumScreen({super.key});

  @override
  State<PremiumScreen> createState() => _PremiumScreenState();
}

class _PremiumScreenState extends State<PremiumScreen> {
  bool _openingCheckout = false;

  Future<void> _subscribe() async {
    setState(() => _openingCheckout = true);
    final url = await context.read<DomainProvider>().subscribeUrl();
    if (!mounted) return;
    setState(() => _openingCheckout = false);
    if (url == null || url.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l.t('comingSoon'))),
      );
      return;
    }
    await openExternalUrl(context, url);
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final scheme = Theme.of(context).colorScheme;
    final rows = <List<String>>[
      <String>[
        l.t('unlimitedChecks'),
        '$freeDailyQuota / day',
        '$proDailyQuota / day'
      ],
      <String>[l.t('bulkScans'), l.t('included'), l.t('included')],
      <String>[l.t('priorityScans'), l.t('notIncluded'), l.t('included')],
      <String>[l.t('apiAccess'), l.t('notIncluded'), l.t('included')],
      <String>[l.t('adFree'), l.t('notIncluded'), l.t('included')],
      <String>[l.t('advancedAnalytics'), l.t('notIncluded'), l.t('included')],
      <String>[l.t('support'), 'Email', 'Priority'],
    ];

    return Scaffold(
      appBar: AppBar(title: Text(l.t('premiumTitle'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          Container(
            padding: const EdgeInsets.all(22),
            decoration: AppTheme.heroGradient(scheme),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                const Icon(Icons.diamond_outlined,
                    color: Colors.white, size: 38),
                const SizedBox(height: 12),
                Text(
                  l.t('premiumTitle'),
                  style: const TextStyle(
                      color: Colors.white,
                      fontSize: 26,
                      fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(
                  l.t('premiumSubtitle'),
                  style: const TextStyle(color: Colors.white70, fontSize: 14),
                ),
                const SizedBox(height: 14),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.16),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '${l.t('currentPlan')}: ${app.isPro ? l.t('proPlan') : l.t('freePlan')}',
                    style: const TextStyle(color: Colors.white, fontSize: 12),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Card(
            elevation: 0,
            clipBehavior: Clip.antiAlias,
            child: Table(
              columnWidths: const <int, TableColumnWidth>{
                0: FlexColumnWidth(2),
                1: FlexColumnWidth(1.2),
                2: FlexColumnWidth(1.2),
              },
              children: <TableRow>[
                TableRow(
                  decoration: BoxDecoration(color: scheme.primaryContainer),
                  children: <Widget>[
                    _headerCell(l.t('feature')),
                    _headerCell(l.t('freePlan')),
                    _headerCell(l.t('proPlan')),
                  ],
                ),
                ...rows.map(
                  (row) => TableRow(children: <Widget>[
                    _cell(row[0], bold: true),
                    _cell(row[1]),
                    _cell(row[2], color: scheme.primary),
                  ]),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            l.t('freeQuotaNote'),
            style: Theme.of(context).textTheme.bodySmall,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 20),
          if (app.isPro)
            FilledButton.tonal(
              onPressed: null,
              child: Text(l.t('currentPlan')),
            )
          else
            FilledButton.icon(
              onPressed: _openingCheckout ? null : _subscribe,
              icon: const Icon(Icons.diamond_outlined),
              label:
                  Text(_openingCheckout ? l.t('loading') : l.t('subscribeBtn')),
            ),
          const SizedBox(height: 18),
          const AdBannerPlaceholder(),
        ],
      ),
    );
  }

  Widget _headerCell(String text) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
        child: Text(text, style: Theme.of(context).textTheme.titleSmall),
      );

  Widget _cell(String text, {bool bold = false, Color? color}) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
        child: Text(
          text,
          style: TextStyle(
            fontSize: 12,
            fontWeight: bold ? FontWeight.w600 : FontWeight.normal,
            color: color,
          ),
        ),
      );
}

/// Small explanatory note; Pro users get an ad-free experience in the app.
class AdBannerPlaceholder extends StatelessWidget {
  const AdBannerPlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: <Widget>[
        const Icon(Icons.info_outline, size: 15),
        const SizedBox(width: 6),
        Text(
          context.l.t('adFree'),
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }
}
