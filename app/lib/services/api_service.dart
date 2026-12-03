import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:domain_scout_pro/config.dart';
import 'package:domain_scout_pro/models/api_models.dart';
import 'package:domain_scout_pro/models/bulk_response.dart';
import 'package:domain_scout_pro/models/domain_result.dart';
import 'package:domain_scout_pro/models/suggestion.dart';
import 'package:http/http.dart' as http;

/// Exception thrown for every network / HTTP / decoding failure.
class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => 'ApiException: $message';
}

/// Thin, typed wrapper around the DomainScout Pro REST API.
class ApiService {
  ApiService({http.Client? client, String baseUrl = apiBaseUrl})
      : _client = client ?? http.Client(),
        _baseUrl = baseUrl;

  final http.Client _client;
  String _baseUrl;
  String? _apiKey;

  String get baseUrl => _baseUrl;

  /// Updates the backend base URL at runtime (e.g. from Settings).
  void setBaseUrl(String value) {
    var normalized = value.trim();
    while (normalized.endsWith('/')) {
      normalized = normalized.substring(0, normalized.length - 1);
    }
    if (normalized.isNotEmpty) {
      _baseUrl = normalized;
    }
  }

  void setApiKey(String? key) =>
      _apiKey = (key != null && key.trim().isNotEmpty) ? key.trim() : null;

  Map<String, String> get _headers => <String, String>{
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (_apiKey != null) 'X-API-Key': _apiKey!,
      };

  Uri _uri(String path) => Uri.parse('$_baseUrl$path');

  Future<Map<String, dynamic>> _request(
    String method,
    String path, {
    Object? body,
  }) async {
    try {
      final http.Response response;
      switch (method) {
        case 'GET':
          response = await _client
              .get(_uri(path), headers: _headers)
              .timeout(apiTimeout);
          break;
        case 'DELETE':
          response = await _client
              .delete(_uri(path), headers: _headers)
              .timeout(apiTimeout);
          break;
        case 'POST':
          response = await _client
              .post(
                _uri(path),
                headers: _headers,
                body: jsonEncode(body ?? <String, dynamic>{}),
              )
              .timeout(apiTimeout);
          break;
        default:
          throw ApiException('Unsupported HTTP method: $method');
      }

      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(
          _extractDetail(response.body, response.statusCode),
          statusCode: response.statusCode,
        );
      }
      if (response.body.trim().isEmpty) {
        return <String, dynamic>{};
      }
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) return decoded;
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
      throw ApiException('Unexpected server response format.');
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw ApiException('The server took too long to respond. Please retry.');
    } on SocketException {
      throw ApiException(
          'No internet connection. Cached favorites are still available offline.');
    } on FormatException {
      throw ApiException('The server returned invalid JSON.');
    } catch (error) {
      throw ApiException('Request failed: $error');
    }
  }

  String _extractDetail(String body, int statusCode) {
    try {
      final decoded = jsonDecode(body);
      if (decoded is Map && decoded['detail'] != null) {
        return decoded['detail'].toString();
      }
      if (decoded is Map && decoded['message'] != null) {
        return decoded['message'].toString();
      }
    } catch (_) {
      // Fall through to the generic message.
    }
    if (statusCode == 404) {
      return 'Backend not found (404). Check the server URL in Settings.';
    }
    if (statusCode == 401 || statusCode == 403) {
      return 'Unauthorized. Check your API key in Settings.';
    }
    if (statusCode == 429) {
      return 'Daily quota reached. Upgrade to Pro or add an API key.';
    }
    if (statusCode >= 500) {
      return 'Server error ($statusCode). Please try again later.';
    }
    return 'Request failed with status $statusCode.';
  }

  Future<HealthResponse> health() async {
    final json = await _request('GET', '/health');
    return HealthResponse.fromJson(json);
  }

  Future<DomainResult> checkDomain(
    String domain, {
    int timeout = 8,
    bool doTlds = true,
  }) async {
    final json = await _request('POST', '/check', body: <String, dynamic>{
      'domain': domain,
      'options': <String, dynamic>{'timeout': timeout, 'do_tlds': doTlds},
    });
    return DomainResult.fromJson(json);
  }

  Future<BulkResponse> bulkCheck(
    List<String> domains, {
    int timeout = 8,
    bool doTlds = true,
  }) async {
    final json = await _request('POST', '/bulk', body: <String, dynamic>{
      'domains': domains,
      'options': <String, dynamic>{'timeout': timeout, 'do_tlds': doTlds},
    });
    return BulkResponse.fromJson(json);
  }

  Future<ExtractResponse> extract(String text) async {
    final json = await _request(
      'POST',
      '/extract',
      body: <String, dynamic>{'text': text},
    );
    return ExtractResponse.fromJson(json);
  }

  Future<SuggestionResponse> suggest({
    required List<String> keywords,
    required List<String> tlds,
    int count = 20,
    String style = 'brandable',
  }) async {
    final json = await _request('POST', '/suggest', body: <String, dynamic>{
      'keywords': keywords,
      'tlds': tlds,
      'count': count,
      'style': style,
    });
    return SuggestionResponse.fromJson(json);
  }

  Future<TrendsResponse> trends() async =>
      TrendsResponse.fromJson(await _request('GET', '/trends'));

  Future<StatsResponse> stats() async =>
      StatsResponse.fromJson(await _request('GET', '/stats'));

  Future<MeResponse> me() async =>
      MeResponse.fromJson(await _request('GET', '/me'));

  Future<List<DomainResult>> getWatchlist() async {
    final json = await _request('GET', '/watchlist');
    return WatchlistResponse.fromJson(json).items;
  }

  Future<DomainResult> addWatchlist(String domain) async {
    final json = await _request(
      'POST',
      '/watchlist',
      body: <String, dynamic>{'domain': domain},
    );
    final item = json['item'];
    if (item is Map<String, dynamic>) return DomainResult.fromJson(item);
    if (item is Map) {
      return DomainResult.fromJson(Map<String, dynamic>.from(item));
    }
    return DomainResult(domain: domain, status: DomainStatus.unknown);
  }

  Future<bool> deleteWatchlist(String domain) async {
    final encoded = Uri.encodeComponent(domain);
    final json = await _request('DELETE', '/watchlist/$encoded');
    return OkResponse.fromJson(json).ok;
  }

  Future<bool> sendFeedback({
    required String message,
    String email = '',
  }) async {
    final json = await _request('POST', '/feedback', body: <String, dynamic>{
      'message': message,
      'email': email,
    });
    return OkResponse.fromJson(json).ok ||
        (json['ok'] == null); // older backends may return an empty object
  }

  Future<String> subscribe() async {
    final json = await _request('POST', '/subscribe');
    final response = SubscribeResponse.fromJson(json);
    return response.checkoutUrl.isNotEmpty
        ? response.checkoutUrl
        : subscribeFallbackUrl;
  }

  /// Client-side CSV export from already-loaded results (works offline).
  /// The backend also offers POST /api/v1/export for fresh domain lists.
  /// Properly quotes commas, quotes and newlines for spreadsheet import.
  String exportCsv(List<DomainResult> results) {
    final columns = <String>[
      'domain',
      'status',
      'flip_score',
      'flip_tier',
      'estimated_value',
      'confidence',
      'registrar',
      'created',
      'expires',
      'days_left',
      'http_code',
      'emails',
      'note',
      'checked_at',
    ];
    String cell(String input) {
      final value = input.replaceAll('"', '""');
      return '"$value"';
    }

    final buffer = StringBuffer()..writeln(columns.map(cell).join(','));
    for (final result in results) {
      final values = <String>[
        result.domain,
        result.status.wireName,
        '${result.flipScore}',
        result.flipTier,
        result.estimatedValue,
        result.confidence,
        result.registrar,
        result.created,
        result.expires,
        result.daysLeft,
        result.httpCode,
        result.emails,
        result.note,
        result.checkedAt,
      ];
      buffer.writeln(values.map(cell).join(','));
    }
    return buffer.toString();
  }

  void dispose() => _client.close();
}
