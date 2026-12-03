import 'dart:convert';

import 'package:flutter/material.dart';

import '../models/suggestion.dart';

/// The canonical domain result object, mirroring the API contract exactly.
///
/// All string fields are kept as strings (the API sends dates and http codes
/// as strings) to avoid brittle parsing. `checkedAt` is kept as raw ISO text
/// and formatted with `intl` only in the UI.
class DomainResult {
  DomainResult({
    this.id = '',
    required this.domain,
    this.status = DomainStatus.unknown,
    this.note = '',
    this.httpCode = '',
    this.title = '',
    this.registrar = '',
    this.created = '',
    this.expires = '',
    this.daysLeft = '',
    this.redirectTo = '',
    this.emails = '',
    this.tldsTaken = const <String>[],
    this.flipScore = 0,
    this.flipTier = '',
    this.estimatedValue = '',
    this.confidence = '',
    this.registerUrl = '',
    this.marketUrl = '',
    this.trademarkUrl = '',
    this.pitch = const Pitch(),
    this.checkedAt = '',
  });

  final String id;
  final String domain;
  final DomainStatus status;
  final String note;
  final String httpCode;
  final String title;
  final String registrar;
  final String created;
  final String expires;
  final String daysLeft;
  final String redirectTo;
  final String emails;
  final List<String> tldsTaken;
  final int flipScore;
  final String flipTier;
  final String estimatedValue;
  final String confidence;
  final String registerUrl;
  final String marketUrl;
  final String trademarkUrl;
  final Pitch pitch;
  final String checkedAt;

  /// Build a (partial) result from a generator suggestion so it can be saved
  /// to the local watchlist before a definitive check has been performed.
  factory DomainResult.fromSuggestion(Suggestion suggestion) {
    return DomainResult(
      id: 'suggestion-${suggestion.domain}',
      domain: suggestion.domain,
      status: suggestion.available == true
          ? DomainStatus.available
          : DomainStatus.unknown,
      note: 'Generated suggestion',
      flipScore: suggestion.score,
      flipTier: suggestion.tier,
    );
  }

  factory DomainResult.fromJson(Map<String, dynamic> json) {
    return DomainResult(
      id: _asString(json['id']),
      domain: _asString(json['domain']),
      status: parseDomainStatus(_asString(json['status'])),
      note: _asString(json['note']),
      httpCode: _asString(json['http_code']),
      title: _asString(json['title']),
      registrar: _asString(json['registrar']),
      created: _asString(json['created']),
      expires: _asString(json['expires']),
      daysLeft: _asString(json['days_left']),
      redirectTo: _asString(json['redirect_to']),
      emails: _asString(json['emails']),
      tldsTaken: _asStringList(json['tlds_taken']),
      flipScore: _asInt(json['flip_score']),
      flipTier: _asString(json['flip_tier']),
      estimatedValue: _asString(json['estimated_value']),
      confidence: _asString(json['confidence']),
      registerUrl: _asString(json['register_url']),
      marketUrl: _asString(json['market_url']),
      trademarkUrl: _asString(json['trademark_url']),
      pitch: json['pitch'] is Map<String, dynamic>
          ? Pitch.fromJson(json['pitch'] as Map<String, dynamic>)
          : const Pitch(),
      checkedAt: _asString(json['checked_at']),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'domain': domain,
        'status': status.wireName,
        'note': note,
        'http_code': httpCode,
        'title': title,
        'registrar': registrar,
        'created': created,
        'expires': expires,
        'days_left': daysLeft,
        'redirect_to': redirectTo,
        'emails': emails,
        'tlds_taken': tldsTaken,
        'flip_score': flipScore,
        'flip_tier': flipTier,
        'estimated_value': estimatedValue,
        'confidence': confidence,
        'register_url': registerUrl,
        'market_url': marketUrl,
        'trademark_url': trademarkUrl,
        'pitch': pitch.toJson(),
        'checked_at': checkedAt,
      };

  String toJsonString() => jsonEncode(toJson());

  static DomainResult fromJsonString(String source) =>
      DomainResult.fromJson(jsonDecode(source) as Map<String, dynamic>);

  DomainResult copyWith({
    String? id,
    String? domain,
    DomainStatus? status,
    String? note,
    String? httpCode,
    String? title,
    String? registrar,
    String? created,
    String? expires,
    String? daysLeft,
    String? redirectTo,
    String? emails,
    List<String>? tldsTaken,
    int? flipScore,
    String? flipTier,
    String? estimatedValue,
    String? confidence,
    String? registerUrl,
    String? marketUrl,
    String? trademarkUrl,
    Pitch? pitch,
    String? checkedAt,
  }) {
    return DomainResult(
      id: id ?? this.id,
      domain: domain ?? this.domain,
      status: status ?? this.status,
      note: note ?? this.note,
      httpCode: httpCode ?? this.httpCode,
      title: title ?? this.title,
      registrar: registrar ?? this.registrar,
      created: created ?? this.created,
      expires: expires ?? this.expires,
      daysLeft: daysLeft ?? this.daysLeft,
      redirectTo: redirectTo ?? this.redirectTo,
      emails: emails ?? this.emails,
      tldsTaken: tldsTaken ?? this.tldsTaken,
      flipScore: flipScore ?? this.flipScore,
      flipTier: flipTier ?? this.flipTier,
      estimatedValue: estimatedValue ?? this.estimatedValue,
      confidence: confidence ?? this.confidence,
      registerUrl: registerUrl ?? this.registerUrl,
      marketUrl: marketUrl ?? this.marketUrl,
      trademarkUrl: trademarkUrl ?? this.trademarkUrl,
      pitch: pitch ?? this.pitch,
      checkedAt: checkedAt ?? this.checkedAt,
    );
  }

  /// First email address, if the backend returned any.
  String get primaryEmail {
    if (emails.isEmpty) return '';
    return emails.split(RegExp(r'[,;\s]+')).firstWhere(
          (part) => part.contains('@'),
          orElse: () => '',
        );
  }

  @override
  String toString() => 'DomainResult($domain, ${status.wireName}, $flipScore)';

  static String _asString(dynamic value) {
    if (value == null) return '';
    return value.toString();
  }

  static int _asInt(dynamic value) {
    if (value is num) return value.round();
    if (value is String) return int.tryParse(value) ?? 0;
    return 0;
  }

  static List<String> _asStringList(dynamic value) {
    if (value is List) {
      return value.map((item) => item.toString()).toList();
    }
    if (value is String && value.isNotEmpty) {
      return value
          .split(RegExp(r'[,;\s]+'))
          .where((s) => s.isNotEmpty)
          .toList();
    }
    return <String>[];
  }
}

/// Outreach pitch returned by the backend.
class Pitch {
  const Pitch({this.subject = '', this.body = ''});

  final String subject;
  final String body;

  factory Pitch.fromJson(Map<String, dynamic> json) => Pitch(
        subject: (json['subject'] ?? '').toString(),
        body: (json['body'] ?? '').toString(),
      );

  Map<String, dynamic> toJson() => <String, dynamic>{
        'subject': subject,
        'body': body,
      };

  bool get isEmpty => subject.isEmpty && body.isEmpty;
}

enum DomainStatus {
  available,
  forSale,
  parked,
  developed,
  expired,
  unknown,
  invalid;
}

extension DomainStatusX on DomainStatus {
  String get wireName {
    switch (this) {
      case DomainStatus.available:
        return 'Available';
      case DomainStatus.forSale:
        return 'For Sale';
      case DomainStatus.parked:
        return 'Parked';
      case DomainStatus.developed:
        return 'Developed';
      case DomainStatus.expired:
        return 'Expired';
      case DomainStatus.unknown:
        return 'Unknown';
      case DomainStatus.invalid:
        return 'Invalid';
    }
  }

  Color get color {
    switch (this) {
      case DomainStatus.available:
        return const Color(0xFF2E7D32);
      case DomainStatus.forSale:
        return const Color(0xFF00838F);
      case DomainStatus.parked:
        return const Color(0xFFF9A825);
      case DomainStatus.developed:
        return const Color(0xFF5E35B1);
      case DomainStatus.expired:
        return const Color(0xFFC62828);
      case DomainStatus.unknown:
        return const Color(0xFF757575);
      case DomainStatus.invalid:
        return const Color(0xFFB71C1C);
    }
  }

  IconData get icon {
    switch (this) {
      case DomainStatus.available:
        return Icons.check_circle_outline;
      case DomainStatus.forSale:
        return Icons.local_offer_outlined;
      case DomainStatus.parked:
        return Icons.park_outlined;
      case DomainStatus.developed:
        return Icons.web;
      case DomainStatus.expired:
        return Icons.event_busy_outlined;
      case DomainStatus.unknown:
        return Icons.help_outline;
      case DomainStatus.invalid:
        return Icons.error_outline;
    }
  }
}

DomainStatus parseDomainStatus(String raw) {
  final normalized =
      raw.trim().toLowerCase().replaceAll(RegExp(r'[_\s]+'), ' ');
  switch (normalized) {
    case 'available':
      return DomainStatus.available;
    case 'for sale':
    case 'forsale':
    case 'for-sale':
      return DomainStatus.forSale;
    case 'parked':
      return DomainStatus.parked;
    case 'developed':
      return DomainStatus.developed;
    case 'expired':
      return DomainStatus.expired;
    case 'invalid':
      return DomainStatus.invalid;
    default:
      return DomainStatus.unknown;
  }
}

/// Shared color scale for flip scores (0-100).
Color scoreColor(int score) {
  if (score >= 80) return const Color(0xFF2E7D32);
  if (score >= 60) return const Color(0xFF7CB342);
  if (score >= 40) return const Color(0xFFF9A825);
  if (score >= 20) return const Color(0xFFEF6C00);
  return const Color(0xFFC62828);
}

String scoreTierLabel(int score) {
  if (score >= 85) return 'Premium Gem';
  if (score >= 70) return 'Strong Flip';
  if (score >= 50) return 'Potential';
  if (score >= 30) return 'Low Potential';
  return 'Skip';
}
