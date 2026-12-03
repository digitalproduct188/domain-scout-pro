import 'domain_result.dart';

/// Summary block returned by `POST /api/v1/bulk`.
class BulkSummary {
  const BulkSummary({
    this.total = 0,
    this.available = 0,
    this.forSale = 0,
    this.parked = 0,
    this.developed = 0,
    this.expired = 0,
    this.avgScore = 0,
  });

  final int total;
  final int available;
  final int forSale;
  final int parked;
  final int developed;
  final int expired;
  final int avgScore;

  factory BulkSummary.fromJson(Map<String, dynamic> json) {
    int read(String key) {
      final value = json[key];
      if (value is num) return value.round();
      return int.tryParse((value ?? '0').toString()) ?? 0;
    }

    return BulkSummary(
      total: read('total'),
      available: read('available'),
      forSale: read('for_sale'),
      parked: read('parked'),
      developed: read('developed'),
      expired: read('expired'),
      avgScore: read('avg_score'),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'total': total,
        'available': available,
        'for_sale': forSale,
        'parked': parked,
        'developed': developed,
        'expired': expired,
        'avg_score': avgScore,
      };
}

class BulkResponse {
  const BulkResponse({
    this.results = const <DomainResult>[],
    this.summary = const BulkSummary(),
  });

  final List<DomainResult> results;
  final BulkSummary summary;

  factory BulkResponse.fromJson(Map<String, dynamic> json) {
    final raw = json['results'];
    final results = <DomainResult>[];
    if (raw is List) {
      for (final item in raw) {
        if (item is Map<String, dynamic>) {
          results.add(DomainResult.fromJson(item));
        } else if (item is Map) {
          results.add(DomainResult.fromJson(Map<String, dynamic>.from(item)));
        }
      }
    }
    return BulkResponse(
      results: results,
      summary: json['summary'] is Map<String, dynamic>
          ? BulkSummary.fromJson(json['summary'] as Map<String, dynamic>)
          : BulkSummary(total: results.length),
    );
  }
}

/// Response of `POST /api/v1/extract` used to normalize pasted text.
class ExtractResponse {
  const ExtractResponse({
    this.domains = const <String>[],
    this.emails = const <String>[],
    this.count = 0,
  });

  final List<String> domains;
  final List<String> emails;
  final int count;

  factory ExtractResponse.fromJson(Map<String, dynamic> json) {
    List<String> strings(dynamic value) {
      if (value is List) return value.map((e) => e.toString()).toList();
      return <String>[];
    }

    return ExtractResponse(
      domains: strings(json['domains']),
      emails: strings(json['emails']),
      count: json['count'] is num
          ? (json['count'] as num).round()
          : strings(json['domains']).length,
    );
  }
}
