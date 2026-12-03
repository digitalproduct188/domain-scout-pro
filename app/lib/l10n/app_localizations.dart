import 'dart:async';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'app_ar.dart';
import 'app_en.dart';

export 'app_ar.dart';
export 'app_en.dart';

/// Handwritten localization: no code generation step required.
///
/// Use `context.l.t('someKey')` in the UI. Missing keys fall back to English
/// and finally to the key itself, so a missing translation never crashes the
/// app. `{placeholders}` are replaced via the optional [params] argument.
class AppLocalizations {
  AppLocalizations(this.locale);

  final Locale locale;

  static AppLocalizations of(BuildContext context) =>
      Localizations.of<AppLocalizations>(context, AppLocalizations) ??
      AppLocalizations(const Locale('en'));

  static const AppLocalizationsDelegate delegate = AppLocalizationsDelegate();

  bool get isRtl => locale.languageCode == 'ar';

  Map<String, String> get _strings =>
      locale.languageCode == 'ar' ? appStringsAr : appStringsEn;

  String t(String key,
      [Map<String, String> params = const <String, String>{}]) {
    var value = _strings[key] ?? appStringsEn[key] ?? key;
    params.forEach((name, replacement) {
      value = value.replaceAll('{$name}', replacement);
    });
    return value;
  }

  /// Locale-aware, exception-safe date formatting.
  String formatDate(DateTime date) {
    try {
      return DateFormat.yMMMd(locale.toString()).format(date.toLocal());
    } catch (_) {
      return date.toLocal().toString().split(' ').first;
    }
  }

  /// Formats an ISO-8601 string returned by the API, e.g. `checked_at`.
  String formatIsoDate(String iso) {
    if (iso.isEmpty) return '';
    final parsed = DateTime.tryParse(iso);
    if (parsed == null) return iso;
    try {
      return DateFormat.yMMMd(locale.toString())
          .add_Hm()
          .format(parsed.toLocal());
    } catch (_) {
      return parsed.toLocal().toString().split('.').first;
    }
  }

  // Convenience getters for the most frequently used strings.
  String get appName => t('appName');
  String get home => t('home');
  String get bulk => t('bulk');
  String get generator => t('generator');
  String get watchlist => t('watchlist');
  String get analytics => t('analytics');
  String get settings => t('settings');
  String get premium => t('premium');
  String get search => t('search');
  String get check => t('check');
  String get cancel => t('cancel');
  String get save => t('save');
  String get delete => t('delete');
  String get share => t('share');
  String get retry => t('retry');
  String get loading => t('loading');
  String get errorTitle => t('errorTitle');
  String get genericError => t('genericError');
}

class AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) =>
      locale.languageCode == 'en' || locale.languageCode == 'ar';

  @override
  Future<AppLocalizations> load(Locale locale) async =>
      AppLocalizations(locale);

  @override
  bool shouldReload(AppLocalizationsDelegate old) => false;
}

extension AppLocalizationsX on BuildContext {
  AppLocalizations get l => AppLocalizations.of(this);
}
