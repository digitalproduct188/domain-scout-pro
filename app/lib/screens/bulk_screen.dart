import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../l10n/app_localizations.dart';
import '../models/bulk_response.dart';
import '../models/domain_result.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/domain_card.dart';
import '../widgets/empty_state.dart';
import '../widgets/loading_shimmer.dart';
import 'check_screen.dart';

/// Multi-line input -> /extract normalization -> /bulk scan -> CSV export.
class BulkScreen extends StatefulWidget {
  const BulkScreen({super.key});

  @override
  State<BulkScreen> createState() => _BulkScreenState();
}

class _BulkScreenState extends State<BulkScreen> {
  final TextEditingController _controller = TextEditingController();
  List<String> _domains = <String>[];

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _normalize() async {
    final state = context.read<DomainProvider>();
    final response = await state.extractText(_controller.text);
    if (!mounted || response == null) return;
    setState(() {
      _domains = List<String>.from(response.domains);
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
          content: Text(context.l.t('extractedCount', <String, String>{
        'n': '${response.domains.length}',
      }))),
    );
  }

  Future<void> _runScan() async {
    var domains = _domains;
    if (domains.isEmpty) {
      // Fall back to a quick local split when the user skipped Normalize.
      domains = _controller.text
          .split(RegExp(r'[\s,;]+'))
          .map((s) => s.trim())
          .where((s) => s.contains('.'))
          .toList();
    }
    if (domains.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l.t('noResults'))),
      );
      return;
    }
    setState(() => _domains = domains);
    await context.read<DomainProvider>().bulkCheck(domains);
  }

  void _export(List<DomainResult> results) {
    final csv = context.read<DomainProvider>().exportCsv(results);
    Share.share(csv, subject: 'DomainScout Pro CSV');
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final state = context.watch<DomainProvider>();
    final summary = state.bulkResponse?.summary;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: <Widget>[
        Text(l.t('bulkSubtitle'),
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
        const SizedBox(height: 14),
        TextField(
          controller: _controller,
          maxLines: 7,
          minLines: 5,
          decoration: InputDecoration(
            labelText: l.t('bulkTitle'),
            hintText: l.t('bulkHint'),
            alignLabelWithHint: true,
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: <Widget>[
            Expanded(
              child: OutlinedButton.icon(
                onPressed: state.isExtracting ? null : _normalize,
                icon: const Icon(Icons.filter_alt_outlined),
                label: Text(
                    state.isExtracting ? l.t('normalizing') : l.t('normalize')),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.icon(
                onPressed: state.isBulkChecking ? null : _runScan,
                icon: const Icon(Icons.play_arrow),
                label: Text(
                    state.isBulkChecking ? l.t('scanning') : l.t('runScan')),
              ),
            ),
          ],
        ),
        if (_domains.isNotEmpty) ...<Widget>[
          const SizedBox(height: 14),
          Card(
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    '${_domains.length} ${l.t('domainsReady')}',
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 4,
                    children: _domains.map((domain) {
                      return Chip(
                        label:
                            Text(domain, style: const TextStyle(fontSize: 11)),
                        deleteIcon: const Icon(Icons.close, size: 14),
                        onDeleted: () => setState(
                          () => _domains =
                              _domains.where((d) => d != domain).toList(),
                        ),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ),
          ),
        ],
        if (state.hasError) ...<Widget>[
          const SizedBox(height: 12),
          Card(
            color: Theme.of(context).colorScheme.errorContainer,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: <Widget>[
                  Icon(Icons.error_outline,
                      color: Theme.of(context).colorScheme.onErrorContainer),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      state.error ?? l.t('genericError'),
                      style: TextStyle(
                          color:
                              Theme.of(context).colorScheme.onErrorContainer),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
        if (summary != null) ...<Widget>[
          const SizedBox(height: 18),
          Text(l.t('summary'), style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 10),
          GridView.count(
            crossAxisCount: 3,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            childAspectRatio: 1.4,
            children: <Widget>[
              _summaryTile(
                  Icons.format_list_numbered, l.t('total'), summary.total),
              _summaryTile(Icons.check_circle_outline, l.t('available'),
                  summary.available),
              _summaryTile(
                  Icons.local_offer_outlined, l.t('forSale'), summary.forSale),
              _summaryTile(Icons.park_outlined, l.t('parked'), summary.parked),
              _summaryTile(Icons.web, l.t('developed'), summary.developed),
              _summaryTile(
                  Icons.score_outlined, l.t('avgScore'), summary.avgScore),
            ],
          ),
          const SizedBox(height: 10),
          Align(
            alignment: AlignmentDirectional.centerEnd,
            child: FilledButton.tonalIcon(
              onPressed: () => _export(state.bulkResponse!.results),
              icon: const Icon(Icons.file_download_outlined),
              label: Text(l.t('exportCsv')),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            l.t('exportHint'),
            style: Theme.of(context).textTheme.bodySmall,
            textAlign: TextAlign.end,
          ),
        ],
        const SizedBox(height: 18),
        Text(l.t('results'), style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 10),
        if (state.isBulkChecking)
          const LoadingShimmer(items: 5)
        else if (state.bulkResponse == null ||
            state.bulkResponse!.results.isEmpty)
          EmptyState(
            icon: Icons.list_alt_outlined,
            title: l.t('noResults'),
            subtitle: l.t('bulkSubtitle'),
          )
        else
          Column(
            children: state.bulkResponse!.results.map((result) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: DomainCard(
                  result: result,
                  isFavorite: app.isFavorite(result.domain),
                  onFavorite: () => app.toggleFavorite(result),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => CheckScreen(domain: result.domain),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        const SizedBox(height: 16),
        const AdBanner(),
      ],
    );
  }

  Widget _summaryTile(IconData icon, String label, int value) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      elevation: 0,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: <Widget>[
          Icon(icon, color: scheme.primary, size: 20),
          const SizedBox(height: 4),
          Text('$value', style: Theme.of(context).textTheme.titleMedium),
          Text(label,
              style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant)),
        ],
      ),
    );
  }
}
