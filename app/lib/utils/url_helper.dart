import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

/// Opens an external URL (affiliate links, checkout, privacy policy).
/// Shows a friendly inline error instead of throwing when no browser exists.
Future<bool> openExternalUrl(BuildContext context, String url) async {
  final trimmed = url.trim();
  if (trimmed.isEmpty) return false;
  final uri = Uri.tryParse(trimmed);
  if (uri == null || (!uri.hasScheme && !trimmed.startsWith('mailto:'))) {
    _showError(context, 'Invalid link');
    return false;
  }
  try {
    final launched = await launchUrl(
      uri,
      mode: uri.scheme == 'mailto'
          ? LaunchMode.platformDefault
          : LaunchMode.externalApplication,
    );
    if (!launched && context.mounted) {
      _showError(context, 'Could not open this link');
    }
    return launched;
  } catch (_) {
    if (context.mounted) _showError(context, 'Could not open this link');
    return false;
  }
}

void _showError(BuildContext context, String message) {
  ScaffoldMessenger.maybeOf(context)?.showSnackBar(
    SnackBar(content: Text(message)),
  );
}
