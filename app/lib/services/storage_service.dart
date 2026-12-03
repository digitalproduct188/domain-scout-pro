import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/domain_result.dart';

/// Local persistence. Everything is best-effort: failures never crash the UI.
class StorageService {
  StorageService({SharedPreferences? preferences, FlutterSecureStorage? secure})
      : _prefs = preferences,
        _secure = secure ?? const FlutterSecureStorage();

  SharedPreferences? _prefs;
  final FlutterSecureStorage _secure;

  static const String _favoritesKey = 'favorites_json';
  static const String _historyKey = 'search_history';
  static const String _themeKey = 'theme_mode';
  static const String _localeKey = 'language_code';
  static const String _apiKeyKey = 'api_key';
  static const String _proKey = 'is_pro';
  static const String _backendUrlKey = 'backend_url';

  Future<void> init() async {
    _prefs ??= await SharedPreferences.getInstance();
  }

  SharedPreferences get _store => _prefs!;

  // ---- Favorites ---------------------------------------------------------

  Future<List<DomainResult>> loadFavorites() async {
    await init();
    final raw = _store.getStringList(_favoritesKey) ?? <String>[];
    final result = <DomainResult>[];
    for (final entry in raw) {
      try {
        result.add(DomainResult.fromJsonString(entry));
      } catch (_) {
        // Skip corrupt / outdated entries instead of breaking the app.
      }
    }
    return result;
  }

  Future<void> saveFavorites(List<DomainResult> favorites) async {
    await init();
    final raw = favorites.map((item) => item.toJsonString()).toList();
    await _store.setStringList(_favoritesKey, raw);
  }

  // ---- Search history ----------------------------------------------------

  Future<List<String>> loadHistory() async {
    await init();
    return _store.getStringList(_historyKey) ?? <String>[];
  }

  Future<void> saveHistory(List<String> history) async {
    await init();
    await _store.setStringList(_historyKey, history.take(20).toList());
  }

  // ---- Theme / locale ----------------------------------------------------

  Future<int> loadThemeModeIndex() async {
    await init();
    return _store.getInt(_themeKey) ?? 0; // 0 = system, 1 = light, 2 = dark
  }

  Future<void> saveThemeModeIndex(int index) async {
    await init();
    await _store.setInt(_themeKey, index);
  }

  Future<String> loadLanguageCode() async {
    await init();
    return _store.getString(_localeKey) ?? 'en';
  }

  Future<void> saveLanguageCode(String code) async {
    await init();
    await _store.setString(_localeKey, code);
  }

  // ---- Backend URL -------------------------------------------------------

  Future<String> loadBackendUrl() async {
    await init();
    return _store.getString(_backendUrlKey) ?? '';
  }

  Future<void> saveBackendUrl(String url) async {
    await init();
    if (url.trim().isEmpty) {
      await _store.remove(_backendUrlKey);
    } else {
      await _store.setString(_backendUrlKey, url.trim());
    }
  }

  // ---- Secure API key ----------------------------------------------------

  Future<String> loadApiKey() async {
    try {
      return await _secure.read(key: _apiKeyKey) ?? '';
    } catch (_) {
      return '';
    }
  }

  Future<void> saveApiKey(String key) async {
    try {
      if (key.trim().isEmpty) {
        await _secure.delete(key: _apiKeyKey);
      } else {
        await _secure.write(key: _apiKeyKey, value: key.trim());
      }
    } catch (_) {
      // Secure storage may be unavailable on unusual devices; fail silently.
    }
  }

  // ---- Pro flag ----------------------------------------------------------

  Future<bool> loadProStatus() async {
    await init();
    return _store.getBool(_proKey) ?? false;
  }

  Future<void> saveProStatus(bool isPro) async {
    await init();
    await _store.setBool(_proKey, isPro);
  }

  // ---- Reset -------------------------------------------------------------

  Future<void> clearAll() async {
    await init();
    await Future.wait<void>(<Future<void>>[
      _store.remove(_favoritesKey),
      _store.remove(_historyKey),
      _store.remove(_themeKey),
      _store.remove(_localeKey),
      _store.remove(_proKey),
      _store.remove(_backendUrlKey),
      _secure.delete(key: _apiKeyKey),
    ]);
  }

  /// Exposed for diagnostics only (e.g. export backup as JSON string).
  String encodeFavorites(List<DomainResult> favorites) =>
      jsonEncode(favorites.map((item) => item.toJson()).toList());
}
