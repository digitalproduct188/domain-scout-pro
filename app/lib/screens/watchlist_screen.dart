import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/app_localizations.dart';
import '../models/domain_result.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/domain_card.dart';
import '../widgets/empty_state.dart';
import 'check_screen.dart';

/// Locally cached favorites, fully usable without a network connection.
class WatchlistScreen extends StatefulWidget {
  const WatchlistScreen({super.key});

  @override
  State<WatchlistScreen> createState() => _WatchlistScreenState();
}

class _WatchlistScreenState extends State<WatchlistScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.read<DomainProvider>().syncWatchlist();
    });
  }

  Future<void> _recheck(DomainResult result) async {
    final updated =
        await context.read<DomainProvider>().checkDomain(result.domain);
    if (!mounted || updated == null) return;
    final app = context.read<AppProvider>();
    if (app.isFavorite(result.domain)) {
      await app.removeFavorite(result.domain);
    }
    await app.addFavorite(updated);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(context.l.t('recheck'))),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final state = context.watch<DomainProvider>();
    final items = app.favorites;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: <Widget>[
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Expanded(
              child: Text(
                l.t('watchSubtitle'),
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant),
              ),
            ),
            TextButton.icon(
              onPressed: () => state.syncWatchlist(),
              icon: const Icon(Icons.sync_outlined, size: 16),
              label: Text(l.t('recheckAll')),
            ),
          ],
        ),
        if (items.isEmpty)
          EmptyState(
            icon: Icons.star_border_outlined,
            title: l.t('watchEmpty'),
            subtitle: l.t('watchEmptyHint'),
          )
        else ...<Widget>[
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Text(
              l.t('swipeHint'),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
          ...items.map((result) {
            return Dismissible(
              key: ValueKey<String>('fav-${result.domain}'),
              direction: DismissDirection.endToStart,
              background: Container(
                alignment: AlignmentDirectional.centerEnd,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.error,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(Icons.delete_outline, color: Colors.white),
              ),
              onDismissed: (_) async {
                await app.removeFavorite(result.domain);
                await state.mirrorWatchlistRemove(result.domain);
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(l.t('deleted'))),
                  );
                }
              },
              child: Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: DomainCard(
                  result: result,
                  isFavorite: true,
                  onFavorite: () async {
                    await app.removeFavorite(result.domain);
                    await state.mirrorWatchlistRemove(result.domain);
                  },
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const CheckScreen(),
                    ),
                  ),
                  trailing: IconButton(
                    tooltip: l.t('recheck'),
                    onPressed: state.isChecking ? null : () => _recheck(result),
                    icon: const Icon(Icons.refresh),
                  ),
                ),
              ),
            );
          }),
        ],
        const SizedBox(height: 16),
        const AdBanner(),
      ],
    );
  }
}
