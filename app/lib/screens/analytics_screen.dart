import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/app_localizations.dart';
import '../models/suggestion.dart';
import '../providers/domain_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/empty_state.dart';
import '../widgets/loading_shimmer.dart';

/// Trends and global statistics with dependency-free bar visualizations.
class AnalyticsScreen extends StatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  State<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends State<AnalyticsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<DomainProvider>().loadAnalytics();
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final state = context.watch<DomainProvider>();
    final scheme = Theme.of(context).colorScheme;

    return RefreshIndicator(
      onRefresh: () => state.loadAnalytics(),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Text(l.t('statsTitle'),
                  style: Theme.of(context).textTheme.titleLarge),
              IconButton(
                tooltip: l.t('refresh'),
                onPressed: () => state.loadAnalytics(),
                icon: const Icon(Icons.refresh),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (state.hasError)
            Card(
              color: scheme.errorContainer,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: <Widget>[
                    Icon(Icons.cloud_off_outlined,
                        color: scheme.onErrorContainer),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '${l.t('offlineBanner')} ${state.error ?? ''}',
                        style: TextStyle(
                            color: scheme.onErrorContainer, fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          if (state.isLoadingAnalytics)
            const LoadingShimmer(items: 4)
          else if (state.stats == null && state.trends == null)
            EmptyState(
              icon: Icons.bar_chart_outlined,
              title: l.t('noData'),
              subtitle: l.t('offlineBanner'),
              actionLabel: l.t('retry'),
              onAction: () => state.loadAnalytics(),
            )
          else ...<Widget>[
            _statsGrid(state.stats, l, scheme),
            const SizedBox(height: 18),
            _barCard(
              l.t('trendTlds'),
              state.trends?.trendingTlds ?? <TrendItem>[],
              scheme,
              l,
            ),
            const SizedBox(height: 14),
            _barCard(l.t('topTlds'), state.stats?.topTlds ?? <TrendItem>[],
                scheme, l),
            const SizedBox(height: 14),
            _keywordCard(
                state.trends?.trendingKeywords ?? <TrendItem>[], l, scheme),
            if (state.trends != null && state.trends!.updatedAt.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(
                  '${l.t('updatedAt')}: ${l.formatIsoDate(state.trends!.updatedAt)}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
          ],
          const SizedBox(height: 16),
          const AdBanner(),
        ],
      ),
    );
  }

  Widget _statsGrid(dynamic stats, AppLocalizations l, ColorScheme scheme) {
    final values = <Map<String, Object>>[
      <String, Object>{
        'icon': Icons.fact_check_outlined,
        'label': l.t('totalChecks'),
        'value': stats?.totalChecks ?? 0,
      },
      <String, Object>{
        'icon': Icons.check_circle_outline,
        'label': l.t('availableFound'),
        'value': stats?.availableFound ?? 0,
      },
      <String, Object>{
        'icon': Icons.score_outlined,
        'label': l.t('avgScoreStats'),
        'value': stats?.avgFlipScore ?? 0,
      },
    ];
    return GridView.count(
      crossAxisCount: 3,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      childAspectRatio: 1.15,
      children: values.map((item) {
        return Card(
          elevation: 0,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              Icon(item['icon']! as IconData, color: scheme.primary, size: 22),
              const SizedBox(height: 6),
              Text('${item['value']}',
                  style: Theme.of(context).textTheme.titleLarge),
              Text(
                item['label']! as String,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _barCard(String title, List<TrendItem> items, ColorScheme scheme,
      AppLocalizations l) {
    final max = items.fold<int>(
        0, (current, item) => item.score > current ? item.score : current);
    return Card(
      elevation: 0,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 14),
            if (items.isEmpty)
              Text(l.t('noData'), style: Theme.of(context).textTheme.bodySmall)
            else
              ...items.take(8).map((item) {
                final ratio =
                    max <= 0 ? 0.0 : (item.score / max).clamp(0.0, 1.0);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Row(
                    children: <Widget>[
                      SizedBox(
                        width: 72,
                        child: Text(
                          item.label.isEmpty ? '—' : item.label,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: LinearProgressIndicator(
                            value: ratio,
                            minHeight: 14,
                            backgroundColor: scheme.surfaceContainerHighest,
                            color: scheme.primary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        width: 32,
                        child: Text('${item.score}', textAlign: TextAlign.end),
                      ),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }

  Widget _keywordCard(
      List<TrendItem> items, AppLocalizations l, ColorScheme scheme) {
    return Card(
      elevation: 0,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(l.t('trendKeywords'),
                style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 12),
            if (items.isEmpty)
              Text(l.t('noData'), style: Theme.of(context).textTheme.bodySmall)
            else
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: items.take(20).map((item) {
                  return Chip(
                    avatar: const Icon(Icons.trending_up, size: 14),
                    label: Text(
                        '${item.label} ${item.score > 0 ? item.score : ''}'),
                    backgroundColor: scheme.primaryContainer.withOpacity(0.45),
                  );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }
}
