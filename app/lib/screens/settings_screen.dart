import 'package:flutter/material.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../l10n/app_localizations.dart';
import '../providers/app_provider.dart';
import '../providers/domain_provider.dart';
import '../utils/url_helper.dart';

/// Preferences, API key, backend info, feedback and about section.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final TextEditingController _apiKey = TextEditingController();
  final TextEditingController _backendUrl = TextEditingController();
  final TextEditingController _email = TextEditingController();
  final TextEditingController _message = TextEditingController();
  bool _obscureKey = true;
  bool _sending = false;
  bool _savingBackend = false;
  String _version = appVersion;

  @override
  void initState() {
    super.initState();
    _apiKey.text = context.read<AppProvider>().apiKey;
    _backendUrl.text = context.read<AppProvider>().backendUrl;
    PackageInfo.fromPlatform().then((info) {
      if (!mounted) return;
      setState(() => _version = '${info.version}+${info.buildNumber}');
    }).catchError((Object _) {});
  }

  @override
  void dispose() {
    _apiKey.dispose();
    _backendUrl.dispose();
    _email.dispose();
    _message.dispose();
    super.dispose();
  }

  Future<void> _saveKey() async {
    final app = context.read<AppProvider>();
    final domain = context.read<DomainProvider>();
    await app.setApiKey(_apiKey.text);
    domain.updateAppProvider(app);
    await domain.loadQuota();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l.t('save'))),
      );
    }
  }

  Future<void> _saveAndTestBackend() async {
    final l = context.l;
    final url = _backendUrl.text.trim();
    if (!AppProvider.isValidBackendUrl(url)) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.t('invalidUrl'))),
      );
      return;
    }
    setState(() => _savingBackend = true);
    final app = context.read<AppProvider>();
    final domain = context.read<DomainProvider>();
    await app.setBackendUrl(url);
    domain.updateAppProvider(app);
    final ok = await domain.checkBackend();
    if (ok) await domain.loadQuota();
    if (!mounted) return;
    setState(() {
      _savingBackend = false;
      _backendUrl.text = app.backendUrl;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          l.t(ok ? 'backendSavedConnected' : 'backendSavedNoConnection'),
        ),
      ),
    );
  }

  Future<void> _resetBackend() async {
    final app = context.read<AppProvider>();
    final domain = context.read<DomainProvider>();
    await app.resetBackendUrl();
    domain.updateAppProvider(app);
    if (mounted) _backendUrl.text = app.backendUrl;
    await domain.checkBackend();
  }

  Future<void> _confirmClear(AppProvider app) async {
    final l = context.l;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l.t('clearDataConfirm')),
        content: Text(l.t('clearDataBody')),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(l.t('cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(l.t('delete')),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    await app.clearAllData();
    _apiKey.clear();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.t('clearData'))),
      );
    }
  }

  Future<void> _sendFeedback() async {
    final message = _message.text.trim();
    if (message.isEmpty) return;
    setState(() => _sending = true);
    final ok = await context.read<DomainProvider>().sendFeedback(
          message,
          _email.text.trim(),
        );
    if (!mounted) return;
    setState(() => _sending = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(context.l.t(ok ? 'feedbackSent' : 'feedbackFailed')),
      ),
    );
    if (ok) _message.clear();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final app = context.watch<AppProvider>();
    final state = context.watch<DomainProvider>();

    return Scaffold(
      appBar: AppBar(title: Text(l.t('settingsTitle'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: <Widget>[
          _sectionTitle(Icons.palette_outlined, l.t('appearance')),
          Card(
            elevation: 0,
            child: Column(
              children: <Widget>[
                ListTile(
                  leading: const Icon(Icons.language),
                  title: Text(l.t('language')),
                  trailing: DropdownButton<String>(
                    value: app.locale.languageCode,
                    onChanged: (value) {
                      if (value != null) app.setLocale(Locale(value));
                    },
                    items: const <DropdownMenuItem<String>>[
                      DropdownMenuItem<String>(
                          value: 'en', child: Text('English')),
                      DropdownMenuItem<String>(
                          value: 'ar', child: Text('العربية')),
                    ],
                  ),
                ),
                const Divider(height: 1),
                _themeTile(ThemeMode.system, l.t('system'),
                    Icons.settings_system_daydream, app),
                _themeTile(ThemeMode.light, l.t('light'),
                    Icons.light_mode_outlined, app),
                _themeTile(
                    ThemeMode.dark, l.t('dark'), Icons.dark_mode_outlined, app),
              ],
            ),
          ),
          const SizedBox(height: 18),
          _sectionTitle(Icons.vpn_key_outlined, l.t('api')),
          Card(
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  TextField(
                    controller: _apiKey,
                    obscureText: _obscureKey,
                    decoration: InputDecoration(
                      labelText: l.t('apiKey'),
                      hintText: l.t('apiKeyHint'),
                      prefixIcon: const Icon(Icons.key_outlined),
                      suffixIcon: IconButton(
                        icon: Icon(_obscureKey
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined),
                        onPressed: () =>
                            setState(() => _obscureKey = !_obscureKey),
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(l.t('secureNote'),
                      style: Theme.of(context).textTheme.bodySmall),
                  const SizedBox(height: 12),
                  Align(
                    alignment: AlignmentDirectional.centerEnd,
                    child: FilledButton.tonal(
                      onPressed: _saveKey,
                      child: Text(l.t('save')),
                    ),
                  ),
                  if (state.me != null) ...<Widget>[
                    const SizedBox(height: 10),
                    Text(
                      '${l.t('dailyQuota')}: ${state.me!.usedToday}/${state.me!.dailyQuota}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          _sectionTitle(Icons.cloud_outlined, l.t('backend')),
          Card(
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  TextField(
                    controller: _backendUrl,
                    keyboardType: TextInputType.url,
                    autocorrect: false,
                    decoration: InputDecoration(
                      labelText: l.t('backendUrl'),
                      hintText: l.t('backendUrlHint'),
                      prefixIcon: const Icon(Icons.link),
                      helperText: l.t('backendUrlHelp'),
                    ),
                  ),
                  const SizedBox(height: 10),
                  _backendStatus(l, state),
                  const SizedBox(height: 12),
                  Row(
                    children: <Widget>[
                      Expanded(
                        child: FilledButton.icon(
                          onPressed:
                              _savingBackend ? null : _saveAndTestBackend,
                          icon: _savingBackend
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Icon(Icons.save_outlined),
                          label: Text(
                            _savingBackend
                                ? l.t('connectionChecking')
                                : l.t('saveAndTest'),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      TextButton(
                        onPressed: _savingBackend ? null : _resetBackend,
                        child: Text(l.t('resetDefault')),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (enableProTestMode) ...<Widget>[
            const SizedBox(height: 18),
            _sectionTitle(Icons.science_outlined, l.t('testMode')),
            Card(
              elevation: 0,
              child: SwitchListTile(
                secondary: const Icon(Icons.workspace_premium_outlined),
                title: Text(l.t('testPro')),
                subtitle: Text(l.t('testProNote')),
                value: app.isPro,
                onChanged: (value) async {
                  await app.setPro(value);
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        l.t(value ? 'proTestEnabled' : 'proTestDisabled'),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 18),
          _sectionTitle(Icons.feedback_outlined, l.t('feedback')),
          Card(
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: <Widget>[
                  TextField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: InputDecoration(
                      labelText: l.t('yourEmail'),
                      prefixIcon: const Icon(Icons.mail_outline),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _message,
                    maxLines: 4,
                    decoration: InputDecoration(
                      labelText: l.t('feedbackHint'),
                      alignLabelWithHint: true,
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _sending ? null : _sendFeedback,
                      icon: const Icon(Icons.send_outlined),
                      label: Text(_sending ? l.t('sending') : l.t('send')),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          _sectionTitle(Icons.storage_outlined, l.t('data')),
          Card(
            elevation: 0,
            child: ListTile(
              leading: const Icon(Icons.delete_forever_outlined),
              title: Text(l.t('clearData')),
              onTap: () => _confirmClear(app),
            ),
          ),
          const SizedBox(height: 18),
          _sectionTitle(Icons.info_outline, l.t('about')),
          Card(
            elevation: 0,
            child: Column(
              children: <Widget>[
                ListTile(
                  leading: const Icon(Icons.radar_outlined),
                  title: Text(l.t('appName')),
                  subtitle: Text('${l.t('version')} $_version'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.privacy_tip_outlined),
                  title: Text(l.t('privacy')),
                  onTap: () => openExternalUrl(context, privacyPolicyUrl),
                ),
                ListTile(
                  leading: const Icon(Icons.description_outlined),
                  title: Text(l.t('terms')),
                  onTap: () => openExternalUrl(context, termsUrl),
                ),
                ListTile(
                  leading: const Icon(Icons.support_agent_outlined),
                  title: Text(l.t('support')),
                  subtitle: Text(supportEmail),
                  onTap: () => openExternalUrl(context, 'mailto:$supportEmail'),
                ),
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Text(
                    l.t('developer'),
                    style: Theme.of(context).textTheme.bodySmall,
                    textAlign: TextAlign.center,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _backendStatus(AppLocalizations l, DomainProvider state) {
    final scheme = Theme.of(context).colorScheme;
    if (state.isCheckingBackend) {
      return Row(
        children: <Widget>[
          const SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
          const SizedBox(width: 8),
          Text(l.t('connectionChecking')),
        ],
      );
    }
    if (state.backendOnline == true) {
      final version = state.backendVersion;
      return Row(
        children: <Widget>[
          const Icon(Icons.check_circle_outline, color: Colors.green, size: 18),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              version == null
                  ? l.t('connectionOk')
                  : '${l.t('connectionOk')} · v$version',
              style: const TextStyle(color: Colors.green),
            ),
          ),
        ],
      );
    }
    if (state.backendOnline == false) {
      return Row(
        children: <Widget>[
          Icon(Icons.error_outline, color: scheme.error, size: 18),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              state.backendMessage ?? l.t('connectionFailed'),
              style: TextStyle(color: scheme.error),
            ),
          ),
        ],
      );
    }
    return Row(
      children: <Widget>[
        Icon(Icons.help_outline, size: 18, color: scheme.onSurfaceVariant),
        const SizedBox(width: 6),
        Text(l.t('backendUnknown')),
      ],
    );
  }

  Widget _sectionTitle(IconData icon, String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: <Widget>[
          Icon(icon, size: 18, color: Theme.of(context).colorScheme.primary),
          const SizedBox(width: 8),
          Text(title, style: Theme.of(context).textTheme.titleMedium),
        ],
      ),
    );
  }

  Widget _themeTile(
    ThemeMode mode,
    String label,
    IconData icon,
    AppProvider app,
  ) {
    return RadioListTile<ThemeMode>(
      value: mode,
      groupValue: app.themeMode,
      title: Text(label),
      secondary: Icon(icon),
      onChanged: (value) {
        if (value != null) app.setThemeMode(value);
      },
    );
  }
}
