"""Deterministic domain-name suggestion engine.

The generator blends supplied keywords with common brand prefixes/suffixes,
supports four styles, never returns duplicates and always honours ``count``.
"""

from __future__ import annotations

import hashlib
import re
from typing import Any, Iterable

DEFAULT_TLDS: tuple[str, ...] = ("com", "io", "ai")

FALLBACK_KEYWORDS: tuple[str, ...] = (
    "nova", "tech", "ai", "hub", "zen", "lab", "gen", "smart", "pixel",
    "orbit", "core", "byte", "flow", "lima", "craft", "vertex", "lumen",
    "spark", "bold", "quick", "nimbus", "fusion", "delta", "prime",
)

PREFIXES: tuple[str, ...] = (
    "", "ly", "io", "ify", "hub", "lab", "gen", "ai", "ko", "get", "go",
    "my", "the", "pro", "neo", "zen", "nova", "smart", "prime", "byte",
    "flow", "core", "one", "ultra", "x", "e", "v", "q",
)

SUFFIXES: tuple[str, ...] = (
    "", "ly", "io", "ify", "hub", "lab", "gen", "ai", "ko", "fy", "o",
    "x", "zone", "base", "net", "co", "site", "ly", "ify", "hub", "gen",
    "ai", "io",
)

AFFIXES: tuple[str, ...] = tuple(dict.fromkeys(PREFIXES + SUFFIXES))

TLD_BONUS: dict[str, int] = {
    "com": 10,
    "ai": 9,
    "io": 7,
    "co": 4,
    "dev": 4,
    "app": 4,
    "org": 3,
    "net": 3,
}

VALID_STYLES = ("brandable", "short", "keyword", "premium")

# Arabic keywords used to be dropped entirely (only [a-z0-9] survived), so
# ``["تقنية"]`` silently fell back to the English fallback list. Transliterate
# the common Arabic/Persian letters instead of discarding the input.
_ARABIC_LETTERS: dict[str, str] = {
    "ا": "a", "أ": "a", "إ": "a", "آ": "a", "ب": "b", "ت": "t", "ث": "th",
    "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
    "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a",
    "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ک": "k", "ل": "l", "م": "m",
    "ن": "n", "ه": "h", "ھ": "h", "و": "w", "ؤ": "w", "ي": "y", "ی": "y",
    "ئ": "y", "ى": "a", "ة": "a", "ء": "", "پ": "p", "چ": "ch", "ژ": "zh",
    "گ": "g", "ۀ": "h",
}
_ARABIC_MAP = {ord(src): dst for src, dst in _ARABIC_LETTERS.items()}


def _transliterate(value: Any) -> str:
    """Romanize Arabic text and drop diacritics/tatweel, leaving the rest as is."""
    text = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", str(value or ""))
    return text.translate(_ARABIC_MAP)


def _clean(value: Any) -> str:
    """Lowercase and strip everything except ASCII letters/digits."""
    return re.sub(r"[^a-z0-9]", "", _transliterate(value).lower())[:14]


def _slug(value: Any) -> str:
    """Like :func:`_clean` but keeps ``-`` so the keyword style can join words."""
    return re.sub(r"[^a-z0-9-]", "", _transliterate(value).lower())[:24]


def _normalize_keywords(keywords: Iterable[Any] | None) -> list[str]:
    result: list[str] = []
    for item in keywords or []:
        cleaned = _clean(item)
        if cleaned and cleaned not in result:
            result.append(cleaned)
    return result or list(FALLBACK_KEYWORDS)


def _normalize_tlds(tlds: Iterable[Any] | None) -> list[str]:
    result: list[str] = []
    for item in tlds or []:
        tld = _clean(str(item).lstrip("."))
        if 1 <= len(tld) <= 10 and tld not in result:
            result.append(tld)
    return result or list(DEFAULT_TLDS)


def _blend_bases(keywords: list[str], style: str) -> list[str]:
    """Build the raw brand stems from keywords."""
    seen: set[str] = set()
    bases: list[str] = []

    def add(name: str) -> None:
        cleaned = _slug(name)
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            bases.append(cleaned)

    for keyword in keywords:
        add(keyword)
        if len(keyword) >= 6:
            add(keyword[:5])
        if len(keyword) >= 4:
            add(keyword[:4])
            add(keyword[:3])
        if len(keyword) >= 5:
            consonants = re.sub(r"[aeiou]", "", keyword)
            if len(consonants) >= 3:
                add(consonants)

    primary = keywords[:8]
    # Keyword style is about "word-word" names. Add those pairs first so they
    # survive the caller's ``count`` limit, and keep the hyphen (``_clean``
    # used to strip it, so this style never produced a single hyphenated name).
    if style == "keyword":
        for first in primary:
            for second in primary:
                if first != second:
                    add(f"{first}-{second}")
    for first in primary:
        for second in primary:
            if first == second:
                continue
            first_cut = max(2, min(3, len(first) // 2))
            second_cut = max(2, min(3, len(second) // 2))
            add(first[:first_cut] + second)
            add(first + second[:second_cut])
            if style in ("brandable", "premium"):
                add(first[:3] + second[-3:])
            if style == "keyword":
                add(f"{first}-{second}")

    return bases


def _candidate_slds(keywords: list[str], style: str) -> list[str]:
    """Produce a deterministic, de-duplicated list of second-level labels."""
    bases = _blend_bases(keywords, style)
    seen: set[str] = set()
    out: list[str] = []

    def add(label: str) -> None:
        label = re.sub(r"[^a-z0-9-]", "", label.lower()).strip("-")
        label = re.sub(r"-{2,}", "-", label)
        if 2 <= len(label) <= 24 and label not in seen:
            seen.add(label)
            out.append(label)

    for base in bases:
        add(base)
        if style == "keyword":
            # Keyword style is about word-word pairs; expanding every base
            # with 50 affixes drowned the pair names out of the result.
            continue
        for affix in AFFIXES:
            if style in ("short", "premium") and len(base) + len(affix) > 8:
                continue
            add(affix + base)
            add(base + affix)
        if style == "brandable":
            for prefix in PREFIXES[:14]:
                for suffix in SUFFIXES[:12]:
                    add(prefix + base + suffix)
        if style == "short":
            add(base[:5])
            add(base[:4])

    return out


def _score(domain: str, style: str) -> int:
    """Stable 35-98 score derived from the domain name itself."""
    sld, _, tld = domain.partition(".")
    digest = hashlib.sha256(f"domainscout-pro|{domain}".encode("utf-8")).digest()
    score = 48 + (digest[0] % 42)

    score += TLD_BONUS.get(tld, 2)
    if len(sld) <= 5:
        score += 8
    elif len(sld) <= 8:
        score += 4
    elif len(sld) > 12:
        score -= 4
    if "-" in sld:
        # The keyword style exists to propose ``word-word`` names, so do not
        # punish it for the very pattern the user asked for.
        score -= 0 if style == "keyword" else 12
    if any(character.isdigit() for character in sld):
        score -= 10
    if style == "short" and len(sld) <= 6:
        score += 3
    if style == "premium" and len(sld) <= 6:
        score += 4

    return max(35, min(98, score))


def _tier(score: int) -> str:
    if score >= 85:
        return "Premium Gem"
    if score >= 70:
        return "Strong Flip"
    if score >= 55:
        return "Moderate"
    return "Low Demand"


def generate_suggestions(
    keywords: Iterable[Any] | None = None,
    tlds: Iterable[Any] | None = None,
    count: int = 20,
    style: str = "brandable",
) -> list[dict[str, Any]]:
    """Return exactly ``count`` unique, deterministic suggestion dictionaries.

    Each dictionary has ``domain``, ``score``, ``tier`` and ``available=None``.
    """
    requested = max(1, min(int(count or 20), 500))
    normalized_style = str(style or "brandable").strip().lower()
    if normalized_style not in VALID_STYLES:
        normalized_style = "brandable"

    kws = _normalize_keywords(keywords)
    extensions = _normalize_tlds(tlds)

    seen: set[str] = set()
    scored: list[tuple[str, int]] = []

    def add_domain(name: str) -> None:
        for extension in extensions:
            domain = f"{name}.{extension}"
            if domain not in seen:
                seen.add(domain)
                scored.append((domain, _score(domain, normalized_style)))

    for label in _candidate_slds(kws, normalized_style):
        add_domain(label)

    # Guarantee enough candidates even for unusual keyword sets.
    index = 0
    while len(scored) < requested and index < (requested * 20 + 200):
        first = kws[index % len(kws)]
        second = kws[(index * 7 + 3) % len(kws)]
        affix = AFFIXES[(index * 5 + 1) % len(AFFIXES)]
        add_domain(f"{first}{affix}{second}" if index % 2 else f"{second}{affix}{first}")
        index += 1

    # Final safety net (e.g. a single very short keyword and one TLD).
    serial = 1
    while len(scored) < requested:
        add_domain(f"{kws[0]}{serial}")
        serial += 1

    scored.sort(key=lambda item: (-item[1], item[0]))
    return [
        {
            "domain": domain,
            "score": score,
            "tier": _tier(score),
            "available": None,
        }
        for domain, score in scored[:requested]
    ]


__all__ = ["generate_suggestions", "DEFAULT_TLDS", "VALID_STYLES"]
