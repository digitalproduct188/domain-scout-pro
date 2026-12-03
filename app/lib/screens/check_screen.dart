import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../l10n/app_localizations.dart';
import '../models/domain_result.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/domain_card.dart';
import '../widgets/empty_state.dart';
import '../widgets/loading_shimmer.dart';
import '../widgets/status_chip.dart';

/// Single-domain check form and full report detail.
class CheckScreen extends StatefulWidget {
  const CheckScreen({super.key, this.domain});

  final String? domain;

  @override
  State<CheckScreen> createState() => _CheckScreenState();
}

class _CheckScreenState extends State<CheckScreen> {
  final TextEditingController _controller = TextEditingController();
  bool _autoStarted = false;

  @override
  void initState() {
    super.initState();
    final initial = widget.domain?.trim() ?? '';
    if (initial.isNotEmpty) {
      _controller.text = initial;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!_autoStarted && mounted) {
          _autoStarted = true;
          _runCheck(initial);
        }
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _runCheck(String raw) async {
    final value = raw.trim();
    if (value.isEmpty) return;
    FocusScope.of(context).unfocus();
    await context.read<DomainProvider>().checkDomain(value);
  }

  Future<void> _copy(String text) async {
    if (text.isEmpty) return;
    await Clipboard.setData(ClipboardData(text: text));
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l.t('copied'))),
      );
    }
  }

  void _share(DomainResult result) {
    final buffer = StringBuffer()
      ..writeln('${result.domain} — ${result.status.wireName}')
      ..writeln(
          '${context.l.t('scoreLabel')}: ${result.flipScore} (${result.flipTier})');
    if (result.estimatedValue.isNotEmpty) {
      buffer.writeln('${context.l.t('valueLabel')}: ${result.estimatedValue}');
    }
    if (result.registerUrl.isNotEmpty) {
      buffer.writeln(result.registerUrl);
    }
    Share.share(buffer.toString());
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final state = context.watch<DomainProvider>();
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(l.t('checkTitle')),
        actions: <Widget>[
          if (state.lastResult != null)
            IconButton(
              tooltip: l.t('shareResult'),
              onPressed: () => _share(state.lastResult!),
              icon: const Icon(Icons.share_outlined),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          Text(
            l.t('checkSubtitle'),
            style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _controller,
            textInputAction: TextInputAction.go,
            onSubmitted: _runCheck,
            decoration: InputDecoration(
              labelText: l.t('enterDomain'),
              hintText: l.t('searchHint'),
              prefixIcon: const Icon(Icons.public),
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed:
                  state.isChecking ? null : () => _runCheck(_controller.text),
              icon: const Icon(Icons.radar_outlined),
              label: Text(state.isChecking ? l.t('checking') : l.t('check')),
            ),
          ),
          if (state.hasError) ...<Widget>[
            const SizedBox(height: 12),
            _errorCard(l, state.error ?? l.t('genericError')),
          ],
          const SizedBox(height: 20),
          if (state.isChecking)
            const LoadingShimmer(items: 3)
          else
            _result(l, app, state),
          const SizedBox(height: 16),
          const AdBanner(),
        ],
      ),
    );
  }

  Widget _errorCard(AppLocalizations l, String message) {
    return Card(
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
                message,
                style: TextStyle(
                    color: Theme.of(context).colorScheme.onErrorContainer),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _result(AppLocalizations l, AppProvider app, DomainProvider state) {
    final result = state.lastResult;
    if (result == null) {
      return EmptyState(
        icon: Icons.domain_outlined,
        title: l.t('noResult'),
        subtitle: l.t('checkSubtitle'),
      );
    }

    final favorite = app.isFavorite(result.domain);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Text(l.t('resultTitle'),
                style: Theme.of(context).textTheme.titleMedium),
            Row(
              children: <Widget>[
                IconButton(
                  tooltip: favorite ? l.t('remove') : l.t('save'),
                  onPressed: () async {
                    await app.toggleFavorite(result);
                    if (mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            app.isFavorite(result.domain)
                                ? l.t('domainSaved')
                                : l.t('domainRemoved'),
                          ),
                        ),
                      );
                    }
                  },
                  icon: Icon(
                    favorite ? Icons.star_rounded : Icons.star_border_rounded,
                    color: favorite ? Colors.amber : null,
                  ),
                ),
                IconButton(
                  tooltip: l.t('shareResult'),
                  onPressed: () => _share(result),
                  icon: const Icon(Icons.share_outlined),
                ),
              ],
            ),
          ],
        ),
        DomainCard(result: result, showAffiliateActions: true),
        const SizedBox(height: 14),
        Card(
          elevation: 0,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    StatusChip(status: result.status),
                    const Spacer(),
                    Text(
                      '${l.t('tierLabel')}: ${result.flipTier.isEmpty ? '—' : result.flipTier}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
                const Divider(height: 20),
                _detail(Icons.confirmation_number_outlined, l.t('httpCode'),
                    result.httpCode),
                _detail(Icons.title, l.t('title'), result.title),
                _detail(Icons.business_outlined, l.t('registrar'),
                    result.registrar),
                _detail(Icons.calendar_today_outlined, l.t('created'),
                    result.created),
                _detail(Icons.event_outlined, l.t('expires'), result.expires),
                _detail(Icons.timelapse, l.t('daysLeft'), result.daysLeft),
                _detail(
                    Icons.open_in_new, l.t('redirectTo'), result.redirectTo),
                _detail(Icons.mail_outline, l.t('emails'), result.emails),
                _detail(Icons.public, l.t('tldsTaken'),
                    result.tldsTaken.join(', ')),
                _detail(Icons.trending_up, l.t('valueLabel'),
                    result.estimatedValue),
                _detail(Icons.verified_outlined, l.t('confidenceLabel'),
                    result.confidence),
                _detail(Icons.schedule, l.t('checkedAt'),
                    l.formatIsoDate(result.checkedAt)),
                if (result.note.isNotEmpty)
                  _detail(Icons.info_outline, l.t('note'), result.note),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        _pitchCard(l, result),
      ],
    );
  }

  Widget _detail(IconData icon, String label, String value) {
    final display = value.trim().isEmpty ? '—' : value;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Icon(icon,
              size: 16, color: Theme.of(context).colorScheme.onSurfaceVariant),
          const SizedBox(width: 10),
          SizedBox(
              width: 110,
              child: Text(label, style: Theme.of(context).textTheme.bodySmall)),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              display,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }

  Widget _pitchCard(AppLocalizations l, DomainResult result) {
    final pitch = result.pitch;
    if (pitch.isEmpty) return const SizedBox.shrink();
    return Card(
      elevation: 0,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                const Icon(Icons.email_outlined),
                const SizedBox(width: 8),
                Text(l.t('pitchGenerator'),
                    style: Theme.of(context).textTheme.titleMedium),
              ],
            ),
            const SizedBox(height: 12),
            Text(l.t('pitchSubject'),
                style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 4),
            _copyableText(pitch.subject, () => _copy(pitch.subject)),
            const SizedBox(height: 12),
            Text(l.t('pitchBody'),
                style: Theme.of(context).textTheme.bodySmall),
            const SizedBox(height: 4),
            _copyableText(pitch.body, () => _copy(pitch.body)),
          ],
        ),
      ),
    );
  }

  Widget _copyableText(String text, VoidCallback onCopy) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(context)
            .colorScheme
            .surfaceContainerHighest
            .withOpacity(0.4),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Expanded(child: Text(text, style: const TextStyle(fontSize: 13))),
          IconButton(
            icon: const Icon(Icons.copy_all_outlined, size: 18),
            onPressed: onCopy,
          ),
        ],
      ),
    );
  }
}
