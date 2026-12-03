import 'package:flutter/material.dart';

import '../models/domain_result.dart';

/// Circular flip-score badge with a color scale and optional tier caption.
class ScoreBadge extends StatelessWidget {
  const ScoreBadge({
    super.key,
    required this.score,
    this.size = 62,
    this.showTier = false,
  });

  final int score;
  final double size;
  final bool showTier;

  @override
  Widget build(BuildContext context) {
    final color = scoreColor(score);
    final clamped = score.clamp(0, 100);
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: color.withOpacity(0.13),
            border: Border.all(color: color.withOpacity(0.55), width: 2),
          ),
          alignment: Alignment.center,
          child: Text(
            '$clamped',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: color,
                  fontWeight: FontWeight.w800,
                ),
          ),
        ),
        if (showTier) ...<Widget>[
          const SizedBox(height: 5),
          Text(
            scoreTierLabel(score),
            style: TextStyle(
                color: color, fontSize: 11, fontWeight: FontWeight.w700),
            textAlign: TextAlign.center,
          ),
        ],
      ],
    );
  }
}
