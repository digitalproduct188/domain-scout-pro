import 'domain_result.dart';
import 'suggestion.dart';

/// `GET /api/v1/trends`
class TrendsResponse {
  const TrendsResponse({
    this.trendingTlds = const <TrendItem>[],
    this.trendingKeywords = const <TrendItem>[],
    this.updatedAt = '',
  });

  final List<TrendItem> trendingTlds;
  final List<TrendItem> trendingKeywords;
  final String updatedAt;

  factory TrendsResponse.fromJson(Map<String, dynamic> json) {
    List<TrendItem> items(dynamic value) {
      if (value is List) {
        return value.map(TrendItem.fromDynamic).toList();
      }
      return <TrendItem>[];
    }

    return TrendsResponse(
      trendingTlds: items(json['trending_tlds']),
      trendingKeywords: items(json['trending_keywords']),
      updatedAt: (json['updated_at'] ?? '').toString(),
    );
  }
}

/// `GET /api/v1/stats`
class StatsResponse {
  const StatsResponse({
    this.totalChecks = 0,
    this.availableFound = 0,
    this.avgFlipScore = 0,
    this.topTlds = const <TrendItem>[],
  });

  final int totalChecks;
  final int availableFound;
  final int avgFlipScore;
  final List<TrendItem> topTlds;

  factory StatsResponse.fromJson(Map<String, dynamic> json) {
    int read(String key) {
      final value = json[key];
      if (value is num) return value.round();
      return int.tryParse((value ?? '0').toString()) ?? 0;
    }

    final rawTop = json['top_tlds'];
    return StatsResponse(
      totalChecks: read('total_checks'),
      availableFound: read('available_found'),
      avgFlipScore: read('avg_flip_score'),
      topTlds: rawTop is List
          ? rawTop.map(TrendItem.fromDynamic).toList()
          : <TrendItem>[],
    );
  }
}

/// `GET /api/v1/me` — quota / tier information.
class MeResponse {
  const MeResponse({
    this.tier = 'free',
    this.dailyQuota = 0,
    this.usedToday = 0,
    this.apiKeyRequired = false,
  });

  final String tier;
  final int dailyQuota;
  final int usedToday;
  final bool apiKeyRequired;

  bool get isPro => tier.toLowerCase() == 'pro';

  factory MeResponse.fromJson(Map<String, dynamic> json) {
    int read(String key) {
      final value = json[key];
      if (value is num) return value.round();
      return int.tryParse((value ?? '0').toString()) ?? 0;
    }

    return MeResponse(
      tier: (json['tier'] ?? 'free').toString(),
      dailyQuota: read('daily_quota'),
      usedToday: read('used_today'),
      apiKeyRequired: json['api_key_required'] is bool
          ? json['api_key_required'] as bool
          : false,
    );
  }
}

/// `GET /api/v1/watchlist`
class WatchlistResponse {
  const WatchlistResponse({this.items = const <DomainResult>[]});

  final List<DomainResult> items;

  factory WatchlistResponse.fromJson(Map<String, dynamic> json) {
    final raw = json['items'];
    final items = <DomainResult>[];
    if (raw is List) {
      for (final item in raw) {
        if (item is Map<String, dynamic>) {
          items.add(DomainResult.fromJson(item));
        } else if (item is Map) {
          items.add(DomainResult.fromJson(Map<String, dynamic>.from(item)));
        }
      }
    }
    return WatchlistResponse(items: items);
  }
}

class HealthResponse {
  const HealthResponse({
    this.status = '',
    this.version = '',
    this.timestamp = '',
  });

  final String status;
  final String version;
  final String timestamp;

  factory HealthResponse.fromJson(Map<String, dynamic> json) => HealthResponse(
        status: (json['status'] ?? '').toString(),
        version: (json['version'] ?? '').toString(),
        timestamp: (json['timestamp'] ?? '').toString(),
      );
}

class OkResponse {
  const OkResponse({this.ok = false});

  final bool ok;

  factory OkResponse.fromJson(Map<String, dynamic> json) => OkResponse(
        ok: json['ok'] is bool ? json['ok'] as bool : false,
      );
}

class SubscribeResponse {
  const SubscribeResponse({this.checkoutUrl = '', this.provider = ''});

  final String checkoutUrl;
  final String provider;

  factory SubscribeResponse.fromJson(Map<String, dynamic> json) =>
      SubscribeResponse(
        checkoutUrl: (json['checkout_url'] ?? '').toString(),
        provider: (json['provider'] ?? '').toString(),
      );
}
