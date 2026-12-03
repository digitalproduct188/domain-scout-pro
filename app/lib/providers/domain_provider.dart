import 'package:flutter/foundation.dart';

import '../config.dart' as config;
import '../models/api_models.dart';
import '../models/bulk_response.dart';
import '../models/domain_result.dart';
import '../models/suggestion.dart';
import '../services/admob_service.dart';
import '../services/api_service.dart' as api;
import 'app_provider.dart';

/// Holds all network-driven state for the domain screens.
class DomainProvider extends ChangeNotifier {
  DomainProvider(this._api, this._app);

  final api.ApiService _api;
  AppProvider _app;

  bool _isChecking = false;
  bool _isBulkChecking = false;
  bool _isExtracting = false;
  bool _isGenerating = false;
  bool _isLoadingAnalytics = false;
  String? _error;
  DomainResult? _lastResult;
  BulkResponse? _bulkResponse;
  ExtractResponse? _extractResponse;
  SuggestionResponse? _suggestionResponse;
  TrendsResponse? _trends;
  StatsResponse? _stats;
  MeResponse? _me;
  bool? _backendOnline;
  bool _isCheckingBackend = false;
  String? _backendMessage;
  String? _backendVersion;
  DateTime? _lastBackendCheck;

  bool get isChecking => _isChecking;
  bool get isBulkChecking => _isBulkChecking;
  bool get isExtracting => _isExtracting;
  bool get isGenerating => _isGenerating;
  bool get isLoadingAnalytics => _isLoadingAnalytics;
  bool get hasError => _error != null && _error!.isNotEmpty;
  String? get error => _error;
  DomainResult? get lastResult => _lastResult;
  BulkResponse? get bulkResponse => _bulkResponse;
  ExtractResponse? get extractResponse => _extractResponse;
  SuggestionResponse? get suggestionResponse => _suggestionResponse;
  TrendsResponse? get trends => _trends;
  StatsResponse? get stats => _stats;
  MeResponse? get me => _me;

  /// `true` = reachable, `false` = failed, `null` = not checked yet.
  bool? get backendOnline => _backendOnline;
  bool get isCheckingBackend => _isCheckingBackend;
  String? get backendMessage => _backendMessage;
  String? get backendVersion => _backendVersion;
  DateTime? get lastBackendCheck => _lastBackendCheck;

  int get remainingQuota {
    final quota = _app.isPro
        ? config.proDailyQuota
        : (_me?.dailyQuota ?? config.freeDailyQuota);
    if (quota <= 0) return -1; // unknown / unlimited
    final left = quota - (_me?.usedToday ?? 0);
    return left < 0 ? 0 : left;
  }

  void updateAppProvider(AppProvider app) {
    final urlChanged = _app.backendUrl != app.backendUrl;
    _app = app;
    _api.setApiKey(app.apiKey);
    _api.setBaseUrl(app.backendUrl);
    if (urlChanged) {
      _backendOnline = null;
      _backendMessage = null;
      _backendVersion = null;
      _lastBackendCheck = null;
    }
  }

  /// Performs a real `GET /health` request and records the result.
  ///
  /// The Home header and the Settings screen use this instead of guessing
  /// connectivity from the URL string.
  Future<bool> checkBackend() async {
    _isCheckingBackend = true;
    _backendMessage = null;
    notifyListeners();
    try {
      final health = await _api.health();
      _backendOnline = true;
      _backendVersion = health.version.isEmpty ? null : health.version;
      _backendMessage = health.status.isEmpty ? null : health.status;
      _lastBackendCheck = DateTime.now();
      // A previous "backend unreachable" banner is no longer relevant.
      if (_error != null &&
          (_error!.contains('Backend') ||
              _error!.contains('connect') ||
              _error!.contains('server'))) {
        _error = null;
      }
      return true;
    } on api.ApiException catch (e) {
      _backendOnline = false;
      _backendVersion = null;
      _backendMessage = e.message;
      _lastBackendCheck = DateTime.now();
      return false;
    } catch (e) {
      _backendOnline = false;
      _backendVersion = null;
      _backendMessage = 'Unexpected error: $e';
      _lastBackendCheck = DateTime.now();
      return false;
    } finally {
      _isCheckingBackend = false;
      notifyListeners();
    }
  }

  Future<void> loadQuota() async {
    try {
      _me = await _api.me();
      notifyListeners();
    } catch (_) {
      // Quota is optional metadata; never block the UI when it is missing.
    }
  }

  Future<DomainResult?> checkDomain(
    String domain, {
    int timeout = 8,
    bool doTlds = true,
  }) async {
    final clean = domain.trim();
    if (clean.isEmpty) {
      _setError('Please enter a domain name.');
      return null;
    }
    _api.setApiKey(_app.apiKey);
    _setChecking(true);
    _error = null;
    notifyListeners();
    try {
      final result =
          await _api.checkDomain(clean, timeout: timeout, doTlds: doTlds);
      _lastResult = result;
      await _app.addHistory(result.domain.isNotEmpty ? result.domain : clean);
      await _loadQuotaQuietly();
      if (!_app.isPro) AdMobService.instance.showInterstitial();
      notifyListeners();
      return result;
    } on api.ApiException catch (e) {
      _setError(e.message);
      return null;
    } catch (e) {
      _setError('Unexpected error: $e');
      return null;
    } finally {
      _setChecking(false);
      notifyListeners();
    }
  }

  Future<BulkResponse?> bulkCheck(
    List<String> domains, {
    int timeout = 8,
    bool doTlds = true,
  }) async {
    if (domains.isEmpty) {
      _setError('Add at least one domain to scan.');
      return null;
    }
    _api.setApiKey(_app.apiKey);
    _isBulkChecking = true;
    _error = null;
    notifyListeners();
    try {
      final response =
          await _api.bulkCheck(domains, timeout: timeout, doTlds: doTlds);
      _bulkResponse = response;
      await _loadQuotaQuietly();
      if (!_app.isPro) AdMobService.instance.showInterstitial();
      notifyListeners();
      return response;
    } on api.ApiException catch (e) {
      _setError(e.message);
      return null;
    } catch (e) {
      _setError('Unexpected error: $e');
      return null;
    } finally {
      _isBulkChecking = false;
      notifyListeners();
    }
  }

  Future<ExtractResponse?> extractText(String text) async {
    if (text.trim().isEmpty) {
      _setError('Paste some text or domains first.');
      return null;
    }
    _isExtracting = true;
    _error = null;
    notifyListeners();
    try {
      final response = await _api.extract(text);
      _extractResponse = response;
      notifyListeners();
      return response;
    } on api.ApiException catch (e) {
      _setError(e.message);
      return null;
    } catch (e) {
      _setError('Unexpected error: $e');
      return null;
    } finally {
      _isExtracting = false;
      notifyListeners();
    }
  }

  Future<SuggestionResponse?> generateSuggestions({
    required List<String> keywords,
    required List<String> tlds,
    required String style,
    int count = 20,
  }) async {
    if (keywords.isEmpty) {
      _setError('Enter at least one keyword.');
      return null;
    }
    _api.setApiKey(_app.apiKey);
    _isGenerating = true;
    _error = null;
    notifyListeners();
    try {
      final response = await _api.suggest(
        keywords: keywords,
        tlds: tlds,
        style: style,
        count: count,
      );
      _suggestionResponse = response;
      await _loadQuotaQuietly();
      notifyListeners();
      return response;
    } on api.ApiException catch (e) {
      _setError(e.message);
      return null;
    } catch (e) {
      _setError('Unexpected error: $e');
      return null;
    } finally {
      _isGenerating = false;
      notifyListeners();
    }
  }

  Future<void> loadAnalytics() async {
    _isLoadingAnalytics = true;
    _error = null;
    notifyListeners();
    try {
      final results = await Future.wait<Object>(<Future<Object>>[
        _api.trends(),
        _api.stats(),
      ]);
      _trends = results[0] as TrendsResponse;
      _stats = results[1] as StatsResponse;
    } on api.ApiException catch (e) {
      _setError(e.message);
    } catch (e) {
      _setError('Unexpected error: $e');
    } finally {
      _isLoadingAnalytics = false;
      notifyListeners();
    }
  }

  /// Best-effort mirror sync. Local favorites always remain the source of
  /// truth so the app is fully usable offline.
  Future<void> syncWatchlist() async {
    if (!_app.hasApiKey) return;
    try {
      final remote = await _api.getWatchlist();
      if (remote.isEmpty) return;
      final merged = <DomainResult>[..._app.favorites];
      for (final item in remote) {
        if (!merged.any((existing) =>
            existing.domain.toLowerCase() == item.domain.toLowerCase())) {
          merged.add(item);
        }
      }
      await _app.replaceFavorites(merged);
    } catch (_) {
      // Keep the cached list; offline is a supported mode.
    }
  }

  Future<void> mirrorWatchlistAdd(String domain) async {
    if (!_app.hasApiKey) return;
    try {
      await _api.addWatchlist(domain);
    } catch (_) {
      // Local storage already saved it; ignore remote failure.
    }
  }

  Future<void> mirrorWatchlistRemove(String domain) async {
    if (!_app.hasApiKey) return;
    try {
      await _api.deleteWatchlist(domain);
    } catch (_) {
      // Local storage already removed it; ignore remote failure.
    }
  }

  Future<bool> sendFeedback(String message, String email) async {
    _error = null;
    try {
      return await _api.sendFeedback(message: message, email: email);
    } on api.ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Could not send feedback.');
      return false;
    }
  }

  Future<String?> subscribeUrl() async {
    try {
      return await _api.subscribe();
    } on api.ApiException catch (e) {
      _setError(e.message);
      return null;
    } catch (_) {
      _setError('Subscriptions are unavailable right now.');
      return null;
    }
  }

  String exportCsv(List<DomainResult> results) => _api.exportCsv(results);

  void clearError() {
    _error = null;
    notifyListeners();
  }

  void _setChecking(bool value) {
    _isChecking = value;
  }

  Future<void> _loadQuotaQuietly() async {
    try {
      _me = await _api.me();
    } catch (_) {
      // Keep the previously known quota when refresh fails.
    }
  }

  void _setError(String message) {
    _error = message;
  }
}
