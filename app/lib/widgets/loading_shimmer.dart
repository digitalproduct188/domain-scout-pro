import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';

/// Skeleton placeholder used while API requests are in flight.
class LoadingShimmer extends StatelessWidget {
  const LoadingShimmer({super.key, this.items = 4, this.withScore = true});

  final int items;
  final bool withScore;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final base = isDark ? const Color(0xFF232833) : const Color(0xFFE6EAF1);
    final highlight =
        isDark ? const Color(0xFF333B49) : const Color(0xFFF6F8FC);

    return Shimmer.fromColors(
      baseColor: base,
      highlightColor: highlight,
      child: Column(
        children: List<Widget>.generate(items, (index) {
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: base,
              borderRadius: BorderRadius.circular(16),
            ),
            height: 118,
            child: Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Container(height: 14, width: 140, color: highlight),
                      const SizedBox(height: 12),
                      Container(
                          height: 10, width: double.infinity, color: highlight),
                      const SizedBox(height: 8),
                      Container(height: 10, width: 90, color: highlight),
                    ],
                  ),
                ),
                if (withScore)
                  Container(
                    width: 48,
                    height: 48,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white,
                    ),
                  ),
              ],
            ),
          );
        }),
      ),
    );
  }
}
