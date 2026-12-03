import 'package:flutter/material.dart';

import '../config.dart' as config;
import '../models/domain_result.dart';
import '../services/storage_service.dart';

/// User preferences, favorites, history, API key and subscription status.
/// All mutations are persisted immediately and the UI updates optimistically.
class AppProvider extends ChangeNotifier {
  AppProvider({StorageService? storage})
      : _storage = storage ?? StorageService();

  final StorageService _storage;

  ThemeMode _themeMode = ThemeMode.system;
  Locale _locale = const Locale('en');
  List<DomainResult> _favorites = <DomainResult>[];
  List<String> _history = <String>[];
  String _apiKey = '';
  String _backendUrl = config.apiBaseUrl;
  bool _isPro = false;
  bool _loaded = false;

  bool get isLoaded => _loaded;
  String get backendUrl => _backendUrl;
  ThemeMode get themeMode => _themeMode;
  Locale get locale => _locale;
  bool get isArabic => _locale.languageCode == 'ar';
  List<DomainResult> get favorites => List.unmodifiable(_favorites);
  List<String> get history => List.unmodifiable(_history);
  String get apiKey => _apiKey;
  bool get hasApiKey => _apiKey.trim().isNotEmpty;
  bool get isPro => _isPro;

  Future<void> load() async {
    try {
      final themeIndex = await _storage.loadThemeModeIndex();
      _themeMode = switch (themeIndex) {
        1 => ThemeMode.light,
        2 => ThemeMode.dark,
        _ => ThemeMode.system,
      };
      final code = await _storage.loadLanguageCode();
      _locale = Locale(code == 'ar' ? 'ar' : 'en');
      _favorites = await _storage.loadFavorites();
      _history = await _storage.loadHistory();
      _apiKey = await _storage.loadApiKey();
      _isPro = await _storage.loadProStatus();
      final savedUrl = await _storage.loadBackendUrl();
      if (savedUrl.trim().isNotEmpty) {
        _backendUrl = normalizeBackendUrl(savedUrl);
      }
    } catch (_) {
      // Keep safe defaults if a device refuses storage access.
    }
    _loaded = true;
    notifyListeners();
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    _themeMode = mode;
    notifyListeners();
    final index = switch (mode) {
      ThemeMode.light => 1,
      ThemeMode.dark => 2,
      ThemeMode.system => 0,
    };
    await _storage.saveThemeModeIndex(index);
  }

  Future<void> toggleTheme() async {
    final next =
        _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    await setThemeMode(next);
  }

  Future<void> setLocale(Locale locale) async {
    _locale =
        locale.languageCode == 'ar' ? const Locale('ar') : const Locale('en');
    notifyListeners();
    await _storage.saveLanguageCode(_locale.languageCode);
  }

  Future<void> toggleLanguage() async =>
      setLocale(isArabic ? const Locale('en') : const Locale('ar'));

  bool isFavorite(String domain) {
    final key = domain.trim().toLowerCase();
    return _favorites.any((item) => item.domain.toLowerCase() == key);
  }

  Future<void> toggleFavorite(DomainResult result) async {
    final key = result.domain.trim().toLowerCase();
    final existing = _favorites.indexWhere(
      (item) => item.domain.toLowerCase() == key,
    );
    if (existing >= 0) {
      _favorites.removeAt(existing);
    } else {
      _favorites.insert(0, result);
    }
    notifyListeners();
    await _storage.saveFavorites(_favorites);
  }

  Future<void> addFavorite(DomainResult result) async {
    final key = result.domain.trim().toLowerCase();
    if (_favorites.any((item) => item.domain.toLowerCase() == key)) return;
    _favorites.insert(0, result);
    notifyListeners();
    await _storage.saveFavorites(_favorites);
  }

  Future<void> removeFavorite(String domain) async {
    final key = domain.trim().toLowerCase();
    _favorites.removeWhere((item) => item.domain.toLowerCase() == key);
    notifyListeners();
    await _storage.saveFavorites(_favorites);
  }

  Future<void> replaceFavorites(Iterable<DomainResult> items) async {
    _favorites = items.toList();
    notifyListeners();
    await _storage.saveFavorites(_favorites);
  }

  Future<void> addHistory(String query) async {
    final value = query.trim().toLowerCase();
    if (value.isEmpty) return;
    _history.removeWhere((item) => item == value);
    _history.insert(0, value);
    _history = _history.take(20).toList();
    notifyListeners();
    await _storage.saveHistory(_history);
  }

  Future<void> clearHistory() async {
    _history = <String>[];
    notifyListeners();
    await _storage.saveHistory(_history);
  }

  Future<void> setApiKey(String key) async {
    _apiKey = key.trim();
    notifyListeners();
    await _storage.saveApiKey(_apiKey);
  }

  /// Normalizes a backend base URL: trims spaces and trailing slashes.
  static String normalizeBackendUrl(String raw) {
    var value = raw.trim();
    while (value.endsWith('/')) {
      value = value.substring(0, value.length - 1);
    }
    return value;
  }

  /// Returns true when [value] is a plausible absolute HTTP(S) URL.
  static bool isValidBackendUrl(String value) {
    final normalized = normalizeBackendUrl(value);
    if (!normalized.startsWith('http://') &&
        !normalized.startsWith('https://')) {
      return false;
    }
    final uri = Uri.tryParse(normalized);
    return uri != null && uri.host.isNotEmpty;
  }

  Future<void> setBackendUrl(String url) async {
    final normalized = normalizeBackendUrl(url);
    _backendUrl = normalized.isEmpty ? config.apiBaseUrl : normalized;
    notifyListeners();
    await _storage.saveBackendUrl(_backendUrl);
  }

  Future<void> resetBackendUrl() async {
    _backendUrl = config.apiBaseUrl;
    notifyListeners();
    await _storage.saveBackendUrl(_backendUrl);
  }

  Future<void> setPro(bool value) async {
    _isPro = value;
    notifyListeners();
    await _storage.saveProStatus(value);
  }

  Future<void> clearAllData() async {
    await _storage.clearAll();
    _favorites = <DomainResult>[];
    _history = <String>[];
    _apiKey = '';
    _isPro = false;
    _themeMode = ThemeMode.system;
    _locale = const Locale('en');
    _backendUrl = config.apiBaseUrl;
    notifyListeners();
  }
}
