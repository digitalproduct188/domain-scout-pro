/// Models for `POST /api/v1/suggest`.

class Suggestion {
  const Suggestion({
    required this.domain,
    this.score = 0,
    this.tier = '',
    this.available,
  });

  final String domain;
  final int score;
  final String tier;

  /// `null` means "not checked yet"; tap the suggestion to run a full check.
  final bool? available;

  factory Suggestion.fromJson(Map<String, dynamic> json) {
    return Suggestion(
      domain: (json['domain'] ?? '').toString(),
      score: json['score'] is num
          ? (json['score'] as num).round()
          : int.tryParse((json['score'] ?? '0').toString()) ?? 0,
      tier: (json['tier'] ?? '').toString(),
      available: json['available'] is bool ? json['available'] as bool : null,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'domain': domain,
        'score': score,
        'tier': tier,
        'available': available,
      };

  Suggestion copyWith(
      {String? domain, int? score, String? tier, bool? available}) {
    return Suggestion(
      domain: domain ?? this.domain,
      score: score ?? this.score,
      tier: tier ?? this.tier,
      available: available ?? this.available,
    );
  }
}

class SuggestionResponse {
  const SuggestionResponse({
    this.suggestions = const <Suggestion>[],
    this.count = 0,
  });

  final List<Suggestion> suggestions;
  final int count;

  factory SuggestionResponse.fromJson(Map<String, dynamic> json) {
    final raw = json['suggestions'];
    final items = <Suggestion>[];
    if (raw is List) {
      for (final item in raw) {
        if (item is Map<String, dynamic>) {
          items.add(Suggestion.fromJson(item));
        } else if (item is Map) {
          items.add(Suggestion.fromJson(Map<String, dynamic>.from(item)));
        }
      }
    }
    return SuggestionResponse(
      suggestions: items,
      count:
          json['count'] is num ? (json['count'] as num).round() : items.length,
    );
  }
}

/// One entry in a trends / top-TLDs list. The backend may return either a
/// string or an object such as `{"tld":"ai","score":92}`, so we accept both.
class TrendItem {
  const TrendItem({required this.label, this.score = 0});

  final String label;
  final int score;

  factory TrendItem.fromDynamic(dynamic value) {
    if (value is String) return TrendItem(label: value);
    if (value is Map) {
      final map = Map<String, dynamic>.from(value);
      final label =
          (map['tld'] ?? map['keyword'] ?? map['label'] ?? map['name'] ?? '')
              .toString();
      final rawScore = map['score'] ?? map['count'] ?? 0;
      final score = rawScore is num
          ? rawScore.round()
          : int.tryParse(rawScore.toString()) ?? 0;
      return TrendItem(label: label, score: score);
    }
    return TrendItem(label: value?.toString() ?? '');
  }
}
