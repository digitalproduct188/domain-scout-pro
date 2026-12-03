import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../l10n/app_localizations.dart';
import '../models/domain_result.dart';
import '../utils/url_helper.dart';
import 'score_badge.dart';
import 'status_chip.dart';

/// Compact but information-dense result card used in every list.
class DomainCard extends StatelessWidget {
  const DomainCard({
    super.key,
    required this.result,
    this.onTap,
    this.onFavorite,
    this.isFavorite = false,
    this.showAffiliateActions = true,
    this.trailing,
  });

  final DomainResult result;
  final VoidCallback? onTap;
  final VoidCallback? onFavorite;
  final bool isFavorite;
  final bool showAffiliateActions;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final scheme = Theme.of(context).colorScheme;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      color: Theme.of(context).cardTheme.color ??
          (Theme.of(context).brightness == Brightness.dark
              ? const Color(0xFF191D25)
              : Colors.white),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          result.domain.isEmpty ? '—' : result.domain,
                          style:
                              Theme.of(context).textTheme.titleMedium?.copyWith(
                                    color: scheme.primary,
                                  ),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: <Widget>[
                            StatusChip(status: result.status, dense: true),
                            if (result.flipTier.isNotEmpty)
                              Text(
                                result.flipTier,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: scheme.onSurfaceVariant,
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  if (trailing != null) trailing!,
                  if (onFavorite != null)
                    IconButton(
                      tooltip: isFavorite ? l.t('remove') : l.t('save'),
                      onPressed: onFavorite,
                      icon: Icon(
                        isFavorite
                            ? Icons.star_rounded
                            : Icons.star_border_rounded,
                        color:
                            isFavorite ? Colors.amber : scheme.onSurfaceVariant,
                      ),
                    ),
                  const SizedBox(width: 2),
                  ScoreBadge(score: result.flipScore, size: 54),
                ],
              ),
              if (result.note.isNotEmpty) ...<Widget>[
                const SizedBox(height: 10),
                Text(
                  result.note,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style:
                      TextStyle(fontSize: 13, color: scheme.onSurfaceVariant),
                ),
              ],
              const SizedBox(height: 10),
              Wrap(
                spacing: 14,
                runSpacing: 6,
                children: <Widget>[
                  if (result.estimatedValue.isNotEmpty)
                    _meta(context, Icons.attach_money, result.estimatedValue),
                  if (result.registrar.isNotEmpty)
                    _meta(context, Icons.business_outlined, result.registrar),
                  if (result.tldsTaken.isNotEmpty)
                    _meta(context, Icons.public,
                        '${l.t('tldsTaken')}: ${result.tldsTaken.join(', ')}'),
                  if (result.checkedAt.isNotEmpty)
                    _meta(context, Icons.schedule,
                        l.formatIsoDate(result.checkedAt)),
                ],
              ),
              if (showAffiliateActions) ...<Widget>[
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: <Widget>[
                    _action(
                      context,
                      icon: Icons.shopping_cart_outlined,
                      label: l.t('register'),
                      url: result.registerUrl,
                    ),
                    _action(
                      context,
                      icon: Icons.storefront_outlined,
                      label: l.t('checkSedo'),
                      url: result.marketUrl,
                    ),
                    _action(
                      context,
                      icon: Icons.gavel_outlined,
                      label: l.t('trademark'),
                      url: result.trademarkUrl,
                    ),
                    _copyEmailButton(context),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _meta(BuildContext context, IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Icon(icon,
            size: 14, color: Theme.of(context).colorScheme.onSurfaceVariant),
        const SizedBox(width: 4),
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 220),
          child: Text(
            text,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 12,
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      ],
    );
  }

  Widget _action(
    BuildContext context, {
    required IconData icon,
    required String label,
    required String url,
  }) {
    return OutlinedButton.icon(
      onPressed: url.isEmpty ? null : () => openExternalUrl(context, url),
      icon: Icon(icon, size: 15),
      label: Text(label, style: const TextStyle(fontSize: 12)),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 34),
        padding: const EdgeInsets.symmetric(horizontal: 10),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
    );
  }

  Widget _copyEmailButton(BuildContext context) {
    final email = result.primaryEmail;
    return OutlinedButton.icon(
      onPressed: email.isEmpty
          ? null
          : () async {
              await Clipboard.setData(ClipboardData(text: email));
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(context.l.t('copied'))),
                );
              }
            },
      icon: const Icon(Icons.mail_outline, size: 15),
      label:
          Text(context.l.t('copyEmail'), style: const TextStyle(fontSize: 12)),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 34),
        padding: const EdgeInsets.symmetric(horizontal: 10),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
    );
  }
}
