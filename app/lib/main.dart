import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';

import 'l10n/app_localizations.dart';
import 'providers/app_provider.dart';
import 'providers/domain_provider.dart';
import 'screens/bulk_screen.dart';
import 'screens/check_screen.dart';
import 'screens/generator_screen.dart';
import 'screens/home_screen.dart';
import 'screens/premium_screen.dart';
import 'screens/settings_screen.dart';
import 'screens/splash_screen.dart';
import 'screens/analytics_screen.dart';
import 'screens/watchlist_screen.dart';
import 'services/admob_service.dart';
import 'services/api_service.dart';
import 'theme/app_theme.dart';
import 'widgets/main_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AdMobService.instance.initialize();
  runApp(const DomainScoutAppRoot());
}

/// Provider wiring lives above MaterialApp so every screen can read it.
class DomainScoutAppRoot extends StatelessWidget {
  const DomainScoutAppRoot({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider<AppProvider>(
          create: (_) => AppProvider()..load(),
        ),
        ChangeNotifierProxyProvider<AppProvider, DomainProvider>(
          create: (context) => DomainProvider(
            ApiService(),
            Provider.of<AppProvider>(context, listen: false),
          ),
          update: (context, appProvider, previous) {
            final domainProvider =
                previous ?? DomainProvider(ApiService(), appProvider);
            domainProvider.updateAppProvider(appProvider);
            return domainProvider;
          },
        ),
      ],
      child: const DomainScoutApp(),
    );
  }
}

class DomainScoutApp extends StatelessWidget {
  const DomainScoutApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<AppProvider>(
      builder: (context, app, _) {
        return MaterialApp(
          title: 'DomainScout Pro',
          debugShowCheckedModeBanner: false,
          locale: app.locale,
          supportedLocales: const <Locale>[Locale('en'), Locale('ar')],
          localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
            AppLocalizations.delegate,
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          theme: AppTheme.light(),
          darkTheme: AppTheme.dark(),
          themeMode: app.themeMode,
          initialRoute: '/',
          routes: <String, WidgetBuilder>{
            '/': (_) => const SplashScreen(),
            '/home': (_) => const MainShell(),
            '/bulk': (_) => const MainShell(initialIndex: 1),
            '/generator': (_) => const MainShell(initialIndex: 2),
            '/watchlist': (_) => const MainShell(initialIndex: 3),
            '/analytics': (_) => const MainShell(initialIndex: 4),
            '/check': (_) => const CheckScreen(),
            '/premium': (_) => const PremiumScreen(),
            '/settings': (_) => const SettingsScreen(),
          },
          // Explicit directionality guarantees proper RTL layouts in Arabic.
          builder: (context, child) => Directionality(
            textDirection: app.isArabic ? TextDirection.rtl : TextDirection.ltr,
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
    );
  }
}
