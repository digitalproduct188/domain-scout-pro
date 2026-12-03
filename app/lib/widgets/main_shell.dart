import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../screens/analytics_screen.dart';
import '../screens/bulk_screen.dart';
import '../screens/generator_screen.dart';
import '../screens/home_screen.dart';
import '../screens/premium_screen.dart';
import '../screens/settings_screen.dart';
import '../screens/watchlist_screen.dart';
import 'language_theme_switch.dart';

/// Bottom-navigation shell shared by the five primary tabs.
class MainShell extends StatefulWidget {
  const MainShell({super.key, this.initialIndex = 0});

  final int initialIndex;

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  late int _index;

  static const List<Widget> _pages = <Widget>[
    HomeScreen(),
    BulkScreen(),
    GeneratorScreen(),
    WatchlistScreen(),
    AnalyticsScreen(),
  ];

  @override
  void initState() {
    super.initState();
    _index = widget.initialIndex;
  }

  List<String> _titles(AppLocalizations l) => <String>[
        l.t('dashboard'),
        l.t('bulkTitle'),
        l.t('genTitle'),
        l.t('watchTitle'),
        l.t('analyticsTitle'),
      ];

  void _push(Widget page) {
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    return Scaffold(
      appBar: AppBar(
        title: Text(_titles(l)[_index]),
        actions: <Widget>[
          const LanguageThemeSwitch(),
          IconButton(
            tooltip: l.t('premium'),
            onPressed: () => _push(const PremiumScreen()),
            icon: const Icon(Icons.diamond_outlined),
          ),
          IconButton(
            tooltip: l.t('settings'),
            onPressed: () => _push(const SettingsScreen()),
            icon: const Icon(Icons.settings_outlined),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: IndexedStack(index: _index, children: _pages),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _index,
        onTap: (index) => setState(() => _index = index),
        items: <BottomNavigationBarItem>[
          BottomNavigationBarItem(
            icon: const Icon(Icons.dashboard_outlined),
            activeIcon: const Icon(Icons.dashboard),
            label: l.t('home'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.list_alt_outlined),
            activeIcon: const Icon(Icons.list_alt),
            label: l.t('bulk'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.auto_awesome_outlined),
            activeIcon: const Icon(Icons.auto_awesome),
            label: l.t('generator'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.star_border_outlined),
            activeIcon: const Icon(Icons.star),
            label: l.t('watchlist'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.bar_chart_outlined),
            activeIcon: const Icon(Icons.bar_chart),
            label: l.t('analytics'),
          ),
        ],
      ),
    );
  }
}
