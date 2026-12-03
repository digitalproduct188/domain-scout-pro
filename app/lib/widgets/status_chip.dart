import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../models/domain_result.dart';

/// Small, color-coded status pill. Labels are localized for AR / EN.
class StatusChip extends StatelessWidget {
  const StatusChip({super.key, required this.status, this.dense = false});

  final DomainStatus status;
  final bool dense;

  String _label(AppLocalizations l) {
    switch (status) {
      case DomainStatus.available:
        return l.t('statusAvailable');
      case DomainStatus.forSale:
        return l.t('statusForSale');
      case DomainStatus.parked:
        return l.t('statusParked');
      case DomainStatus.developed:
        return l.t('statusDeveloped');
      case DomainStatus.expired:
        return l.t('statusExpired');
      case DomainStatus.unknown:
        return l.t('statusUnknown');
      case DomainStatus.invalid:
        return l.t('statusInvalid');
    }
  }

  @override
  Widget build(BuildContext context) {
    final color = status.color;
    return Chip(
      avatar: Icon(status.icon, size: dense ? 14 : 16, color: color),
      label: Text(
        _label(context.l),
        style: TextStyle(
          color: color,
          fontSize: dense ? 11 : 12,
          fontWeight: FontWeight.w700,
        ),
      ),
      labelPadding: EdgeInsets.symmetric(horizontal: dense ? 4 : 6),
      visualDensity: VisualDensity.compact,
      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
      backgroundColor: color.withOpacity(0.12),
      side: BorderSide(color: color.withOpacity(0.35)),
    );
  }
}
