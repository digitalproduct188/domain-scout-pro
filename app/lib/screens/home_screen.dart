import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/app_localizations.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../theme/app_theme.dart';
import '../widgets/ad_banner.dart';
import '../widgets/domain_card.dart';
import '../widgets/empty_state.dart';
import '../widgets/main_shell.dart';
import '../widgets/score_badge.dart';
import 'check_screen.dart';
import 'premium_screen.dart';

/// Dashboard: search entry point, quick stats, latest result and shortcuts.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final TextEditingController _controller = TextEditingController();
  int _sessionChecks = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final app = context.read<AppProvider>();
      context.read<DomainProvider>()
        ..updateAppProvider(app)
        ..checkBackend()
        ..loadQuota()
        ..syncWatchlist();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _submit(String raw) async {
    final value = raw.trim();
    if (value.isEmpty) return;
    _sessionChecks++;
    final result = await context.read<DomainProvider>().checkDomain(value);
    if (!mounted || result == null) return;
    FocusScope.of(context).unfocus();
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const CheckScreen()),
    );
  }

  void _openTab(int index) {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(builder: (_) => MainShell(initialIndex: index)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final domain = context.watch<DomainProvider>();
    final scheme = Theme.of(context).colorScheme;

    return RefreshIndicator(
      onRefresh: () async {
        await domain.checkBackend();
        await domain.loadQuota();
        await domain.syncWatchlist();
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          _hero(l, scheme, domain),
          const SizedBox(height: 16),
          if (domain.hasError)
            _errorBanner(context, l, domain.error ?? l.t('genericError')),
          _searchCard(context, l, scheme),
          const SizedBox(height: 18),
          _quickStats(l, scheme, app, domain),
          const SizedBox(height: 18),
          _shortcuts(l, scheme),
          const SizedBox(height: 18),
          _latestCheck(context, l, app, domain),
          const SizedBox(height: 18),
          _recentSearches(context, l, app),
          const SizedBox(height: 18),
          _proCard(l, scheme),
          const SizedBox(height: 16),
          const AdBanner(),
        ],
      ),
    );
  }

  Widget _hero(
    AppLocalizations l,
    ColorScheme scheme,
    DomainProvider domain,
  ) {
    final checking = domain.isCheckingBackend;
    final online = domain.backendOnline;
    final IconData icon = checking
        ? Icons.cloud_sync_outlined
        : online == true
            ? Icons.cloud_done_outlined
            : online == false
                ? Icons.cloud_off_outlined
                : Icons.cloud_queue_outlined;
    final String label = checking
        ? l.t('connectionChecking')
        : online == true
            ? l.t('backendOnline')
            : online == false
                ? l.t('backendOffline')
                : l.t('backendUnknown');
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: AppTheme.heroGradient(scheme),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            l.t('welcome'),
            style: const TextStyle(color: Colors.white70, fontSize: 13),
          ),
          const SizedBox(height: 6),
          Text(
            l.t('tagline'),
            style: const TextStyle(
              color: Colors.white,
              fontSize: 26,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 12),
          GestureDetector(
            onTap: checking ? null : () => domain.checkBackend(),
            child: Row(
              children: <Widget>[
                Icon(icon, size: 16, color: Colors.white),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(
                    label,
                    style: const TextStyle(color: Colors.white, fontSize: 12),
                  ),
                ),
                if (!checking) ...<Widget>[
                  const SizedBox(width: 6),
                  const Icon(Icons.refresh, size: 14, color: Colors.white70),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _errorBanner(
      BuildContext context, AppLocalizations l, String message) {
    return Card(
      color: Theme.of(context).colorScheme.errorContainer,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        child: Row(
          children: <Widget>[
            Icon(Icons.offline_bolt_outlined,
                color: Theme.of(context).colorScheme.onErrorContainer),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                message,
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onErrorContainer,
                    fontSize: 12),
              ),
            ),
            TextButton(
              onPressed: context.read<DomainProvider>().clearError,
              child: Text(l.t('close')),
            ),
          ],
        ),
      ),
    );
  }

  Widget _searchCard(
      BuildContext context, AppLocalizations l, ColorScheme scheme) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            TextField(
              controller: _controller,
              textInputAction: TextInputAction.go,
              onSubmitted: _submit,
              decoration: InputDecoration(
                labelText: l.t('enterDomain'),
                hintText: l.t('searchHint'),
                prefixIcon: const Icon(Icons.search),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: () => _submit(_controller.text),
                icon: const Icon(Icons.radar_outlined),
                label: Text(l.t('check')),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickStats(
    AppLocalizations l,
    ColorScheme scheme,
    AppProvider app,
    DomainProvider domain,
  ) {
    final remaining = domain.remainingQuota;
    return Row(
      children: <Widget>[
        Expanded(
          child: _statCard(
            Icons.star_outline,
            '${app.favorites.length}',
            l.t('favoritesCount'),
            scheme,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _statCard(
            Icons.fact_check_outlined,
            '$_sessionChecks',
            l.t('checksCount'),
            scheme,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _statCard(
            Icons.local_fire_department_outlined,
            remaining < 0 ? '∞' : '$remaining',
            l.t('quotaLeft',
                <String, String>{'n': remaining < 0 ? '∞' : '$remaining'}),
            scheme,
          ),
        ),
      ],
    );
  }

  Widget _statCard(
      IconData icon, String value, String label, ColorScheme scheme) {
    return Card(
      elevation: 0,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
        child: Column(
          children: <Widget>[
            Icon(icon, color: scheme.primary, size: 22),
            const SizedBox(height: 6),
            Text(value, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 2,
              style: TextStyle(fontSize: 10, color: scheme.onSurfaceVariant),
            ),
          ],
        ),
      ),
    );
  }

  Widget _shortcuts(AppLocalizations l, ColorScheme scheme) {
    final items = <Map<String, Object>>[
      <String, Object>{
        'icon': Icons.list_alt_outlined,
        'title': l.t('scanBulk'),
        'sub': l.t('scanBulkSub'),
        'index': 1,
      },
      <String, Object>{
        'icon': Icons.auto_awesome_outlined,
        'title': l.t('generateNames'),
        'sub': l.t('generateNamesSub'),
        'index': 2,
      },
      <String, Object>{
        'icon': Icons.star_border_outlined,
        'title': l.t('viewWatchlist'),
        'sub': l.t('viewWatchlistSub'),
        'index': 3,
      },
      <String, Object>{
        'icon': Icons.bar_chart_outlined,
        'title': l.t('viewAnalytics'),
        'sub': l.t('viewAnalyticsSub'),
        'index': 4,
      },
    ];
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      childAspectRatio: 1.55,
      children: items.map((item) {
        return Card(
          elevation: 0,
          child: InkWell(
            onTap: () => _openTab(item['index']! as int),
            borderRadius: BorderRadius.circular(12),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: <Widget>[
                  Icon(item['icon']! as IconData,
                      color: scheme.primary, size: 24),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        Text(
                          item['title']! as String,
                          style: const TextStyle(
                              fontSize: 13, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          item['sub']! as String,
                          maxLines: 2,
                          style: TextStyle(
                              fontSize: 10, color: scheme.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _latestCheck(
    BuildContext context,
    AppLocalizations l,
    AppProvider app,
    DomainProvider domain,
  ) {
    final result = domain.lastResult;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Text(l.t('latestCheck'),
                style: Theme.of(context).textTheme.titleMedium),
            if (result != null)
              TextButton(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const CheckScreen(),
                  ),
                ),
                child: Text(l.t('viewAll')),
              ),
          ],
        ),
        if (result == null)
          Card(
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Row(
                children: <Widget>[
                  ScoreBadge(score: 0, size: 48),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      l.t('noResult'),
                      style: TextStyle(
                          color:
                              Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                  ),
                ],
              ),
            ),
          )
        else
          DomainCard(
            result: result,
            isFavorite: app.isFavorite(result.domain),
            onFavorite: () => app.toggleFavorite(result),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => const CheckScreen(),
              ),
            ),
          ),
      ],
    );
  }

  Widget _recentSearches(
      BuildContext context, AppLocalizations l, AppProvider app) {
    if (app.history.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Text(l.t('recentSearches'),
                style: Theme.of(context).textTheme.titleMedium),
            TextButton(
              onPressed: app.clearHistory,
              child: Text(l.t('clear')),
            ),
          ],
        ),
        Wrap(
          spacing: 8,
          children: app.history.take(8).map((item) {
            return ActionChip(
              avatar: const Icon(Icons.history, size: 14),
              label: Text(item),
              onPressed: () {
                _controller.text = item;
                _submit(item);
              },
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _proCard(AppLocalizations l, ColorScheme scheme) {
    return InkWell(
      onTap: () => Navigator.of(context).push(
        MaterialPageRoute<void>(builder: (_) => const PremiumScreen()),
      ),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: AppTheme.heroGradient(scheme),
        child: Row(
          children: <Widget>[
            const Icon(Icons.diamond_outlined, color: Colors.white, size: 32),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    l.t('proPromo'),
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    l.t('proPromoSub'),
                    style: const TextStyle(color: Colors.white70, fontSize: 12),
                  ),
                ],
              ),
            ),
            const Icon(Icons.arrow_forward_ios, color: Colors.white, size: 16),
          ],
        ),
      ),
    );
  }
}
