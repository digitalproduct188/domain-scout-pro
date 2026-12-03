import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/app_localizations.dart';
import '../providers/app_provider.dart';

/// Header control for switching AR/EN and light/dark, persisted via provider.
class LanguageThemeSwitch extends StatelessWidget {
  const LanguageThemeSwitch({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppProvider>();
    final l = context.l;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        IconButton(
          tooltip: app.isArabic ? 'English' : 'العربية',
          onPressed: () => app.toggleLanguage(),
          icon: const Icon(Icons.language),
        ),
        IconButton(
          tooltip: app.themeMode == ThemeMode.dark ? l.t('light') : l.t('dark'),
          onPressed: () => app.toggleTheme(),
          icon: Icon(
            app.themeMode == ThemeMode.dark
                ? Icons.light_mode_outlined
                : Icons.dark_mode_outlined,
          ),
        ),
      ],
    );
  }
}
