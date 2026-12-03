import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/app_localizations.dart';
import '../models/domain_result.dart';
import '../models/suggestion.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../widgets/ad_banner.dart';
import '../widgets/empty_state.dart';
import '../widgets/loading_shimmer.dart';
import '../widgets/score_badge.dart';
import 'check_screen.dart';

/// Keyword-driven name generator with TLD chips and style selection.
class GeneratorScreen extends StatefulWidget {
  const GeneratorScreen({super.key});

  @override
  State<GeneratorScreen> createState() => _GeneratorScreenState();
}

class _GeneratorScreenState extends State<GeneratorScreen> {
  static const List<String> _allTlds = <String>[
    'com',
    'io',
    'ai',
    'net',
    'co',
    'dev',
    'app',
    'xyz',
    'store',
    'tech',
  ];
  static const List<String> _styles = <String>[
    'brandable',
    'short',
    'keyword',
    'premium',
  ];

  final TextEditingController _keywords = TextEditingController();
  Set<String> _selectedTlds = <String>{'com', 'io', 'ai'};
  String _style = 'brandable';
  int _count = 20;

  @override
  void dispose() {
    _keywords.dispose();
    super.dispose();
  }

  String _styleLabel(String style, AppLocalizations l) {
    switch (style) {
      case 'short':
        return l.t('shortStyle');
      case 'keyword':
        return l.t('keywordStyle');
      case 'premium':
        return l.t('premiumStyle');
      default:
        return l.t('brandable');
    }
  }

  Future<void> _generate() async {
    final keywords = _keywords.text
        .split(RegExp(r'[,;]+'))
        .map((s) => s.trim())
        .where((s) => s.isNotEmpty)
        .toList();
    await context.read<DomainProvider>().generateSuggestions(
          keywords: keywords,
          tlds: _selectedTlds.toList(),
          style: _style,
          count: _count,
        );
  }

  Future<void> _check(Suggestion suggestion) async {
    final result =
        await context.read<DomainProvider>().checkDomain(suggestion.domain);
    if (!mounted || result == null) return;
    // The check already ran above; reuse its cached result in the detail view.
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const CheckScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final state = context.watch<DomainProvider>();
    final scheme = Theme.of(context).colorScheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: <Widget>[
        Text(l.t('genSubtitle'),
            style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
        const SizedBox(height: 14),
        Card(
          elevation: 0,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                TextField(
                  controller: _keywords,
                  decoration: InputDecoration(
                    labelText: l.t('keywordsLabel'),
                    hintText: l.t('keywordsHint'),
                    prefixIcon: const Icon(Icons.label_outline),
                  ),
                ),
                const SizedBox(height: 18),
                Text(l.t('tldsLabel'),
                    style: Theme.of(context).textTheme.titleSmall),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: _allTlds.map((tld) {
                    final selected = _selectedTlds.contains(tld);
                    return FilterChip(
                      label: Text('.$tld'),
                      selected: selected,
                      onSelected: (value) => setState(() {
                        if (value) {
                          _selectedTlds.add(tld);
                        } else {
                          _selectedTlds.remove(tld);
                        }
                      }),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 18),
                Text(l.t('styleLabel'),
                    style: Theme.of(context).textTheme.titleSmall),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: _styles.map((style) {
                    return ChoiceChip(
                      label: Text(_styleLabel(style, l)),
                      selected: _style == style,
                      onSelected: (_) => setState(() => _style = style),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                Row(
                  children: <Widget>[
                    Text('${l.t('countLabel')}: $_count',
                        style: Theme.of(context).textTheme.bodySmall),
                    Expanded(
                      child: Slider(
                        min: 5,
                        max: 50,
                        divisions: 9,
                        value: _count.toDouble(),
                        label: '$_count',
                        onChanged: (value) =>
                            setState(() => _count = value.round()),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: state.isGenerating ? null : _generate,
                    icon: const Icon(Icons.auto_awesome),
                    label: Text(state.isGenerating
                        ? l.t('loading')
                        : l.t('generateBtn')),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (state.hasError) ...<Widget>[
          const SizedBox(height: 12),
          Card(
            color: scheme.errorContainer,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Text(
                state.error ?? l.t('genericError'),
                style: TextStyle(color: scheme.onErrorContainer),
              ),
            ),
          ),
        ],
        const SizedBox(height: 18),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Text(l.t('suggestions'),
                style: Theme.of(context).textTheme.titleMedium),
            if (state.suggestionResponse != null)
              Text(
                '${state.suggestionResponse!.count}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
        const SizedBox(height: 4),
        Text(l.t('tapHint'), style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 10),
        if (state.isGenerating)
          const LoadingShimmer(items: 5)
        else if (state.suggestionResponse == null ||
            state.suggestionResponse!.suggestions.isEmpty)
          EmptyState(
            icon: Icons.auto_awesome_outlined,
            title: l.t('noSuggestions'),
            subtitle: l.t('genSubtitle'),
          )
        else
          Column(
            children: state.suggestionResponse!.suggestions.map((suggestion) {
              final saved = app.isFavorite(suggestion.domain);
              return Card(
                elevation: 0,
                child: ListTile(
                  leading: ScoreBadge(score: suggestion.score, size: 44),
                  title: Text(
                    suggestion.domain,
                    style: TextStyle(
                        color: scheme.primary, fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(
                    <String>[
                      suggestion.tier,
                      suggestion.available == null
                          ? l.t('notChecked')
                          : suggestion.available!
                              ? l.t('availableYes')
                              : l.t('availableNo'),
                    ].where((s) => s.isNotEmpty).join(' • '),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  onTap: () => _check(suggestion),
                  trailing: IconButton(
                    tooltip: l.t('saveSuggestion'),
                    onPressed: () async {
                      await app.toggleFavorite(
                        DomainResult.fromSuggestion(suggestion),
                      );
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                              content: Text(l.t(
                                  app.isFavorite(suggestion.domain)
                                      ? 'domainSaved'
                                      : 'domainRemoved'))),
                        );
                      }
                    },
                    icon: Icon(
                      saved ? Icons.star_rounded : Icons.star_border_rounded,
                      color: saved ? Colors.amber : null,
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
}
