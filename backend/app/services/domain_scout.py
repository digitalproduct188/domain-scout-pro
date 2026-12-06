import csv
import io
import json
import random
import re
import socket
import struct
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

# --- إعدادات الربح بالعمولة (ضع روابط الأفلييت الخاصة بك هنا) ---
AFFILIATE_REGISTER_URL = "https://www.namecheap.com/domains/registration/results/?domain={domain}"
AFFILIATE_MARKET_URL = "https://sedo.com/search/?keyword={domain}"
TRADEMARK_CHECK_URL = "https://tmsearch.uspto.gov/search/search-information"

DOMAIN_RE = re.compile(
    r"^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.[A-Za-z0-9-]{1,63})*\.[A-Za-z]{2,63}$"
)
DOMAIN_FIND_RE = re.compile(
    r"\b(?:https?://)?(?:www\.)?([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,63})\b"
)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

JUNK_EMAIL_LOCAL = {
    "noreply", "no-reply", "donotreply", "do-not-reply", "postmaster",
    "abuse", "dmarc", "bounce", "bounces", "mailer-daemon", "webmaster",
    "hostmaster", "wordpress", "wix", "squarespace", "shopify",
}
PRIVACY_EMAIL_HINTS = (
    "redact", "privacy", "proxy", "whoisguard", "domainsbyproxy",
    "withheld", "protected", "registrar", "contactprivacy",
)
PARKING_NS = [
    "sedoparking", "sedo.", "afternic", "parkingcrew", "bodis",
    "hugedomains", "dan.com", "atom.com", "namecheap", "godaddy",
    "parklogic", "above.com", "trafficz", "voodoo.com", "domainparking",
    "uniregistry", "epik", "squadhelp", "atom", "porkbun",
]
SALE_KEYWORDS = [
    "domain for sale", "domain name for sale", "this domain is for sale",
    "buy this domain", "buy this domain name", "domain is for sale",
    "this domain is available", "make an offer", "make offer",
    "for sale by owner", "premium domain for sale", "domain for sale!",
    "this domain may be for sale", "interested in this domain",
    "purchase this domain", "get this domain", "domain available for purchase",
    "is for sale", "for sale —", "for sale |",
]
PARKING_KEYWORDS = [
    "sedo", "afternic", "bodis", "parkingcrew", "hugedomains",
    "this domain has been registered", "domain parking",
    "this web page is parked", "parked domain", "domain is parked",
    "under construction", "coming soon",
]
MARKETPLACES = [
    "sedo.com", "afternic.com", "dan.com", "atom.com", "godaddy.com",
    "hugedomains.com", "namecheap.com", "squadhelp.com", "bodis.com",
    "parkingcrew", "uniregistry", "epik.com",
]
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0",
]
CONTACT_PATHS = ("/contact-us", "/contact", "/about-us", "/about")
POPULAR_TLDS = ("com", "net", "org", "io", "ai", "co")


def normalize_domain(raw: str) -> str:
    s = (raw or "").strip().lower()
    s = re.sub(r"^https?://", "", s)
    s = s.split("/")[0].split("?")[0].split("#")[0].split(":")[0]
    if s.startswith("www."):
        s = s[4:]
    s = s.rstrip(".").strip()
    if "@" in s:
        s = s.split("@")[-1]
    return s


def extract_domains(text: str) -> list[str]:
    seen, out = set(), []
    for line in (text or "").splitlines():
        for m in DOMAIN_FIND_RE.finditer(line):
            d = normalize_domain(m.group(0))
            if DOMAIN_RE.match(d) and d not in seen:
                seen.add(d)
                out.append(d)
        bare = normalize_domain(line.strip().strip(",;\"'"))
        if DOMAIN_RE.match(bare) and bare not in seen:
            seen.add(bare)
            out.append(bare)
    return out


def extract_emails(text: str, domain: str | None = None) -> list[str]:
    if not text:
        return []
    s = re.sub(r"\s*\[at\]\s*|\s*\(at\)\s*|\s+at\s+", "@", text, flags=re.I)
    s = re.sub(r"\s*\[dot\]\s*|\s*\(dot\)\s*|\s+dot\s+", ".", s, flags=re.I)
    found = []
    for m in EMAIL_RE.finditer(s):
        e = m.group(0).lower().strip(".,;:\"'<>")
        if "@" not in e:
            continue
        local, host = e.rsplit("@", 1)
        if local in JUNK_EMAIL_LOCAL:
            continue
        if host.endswith((".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".js", ".css", ".woff", ".woff2")):
            continue
        if any(h in e for h in PRIVACY_EMAIL_HINTS):
            continue
        if host in ("example.com", "example.org", "example.net", "s.w.org", "w.org", "domain.com"):
            continue
        if e not in found:
            found.append(e)
    if domain:
        d = domain.lower().removeprefix("www.")
        found.sort(key=lambda e: (0 if e.rsplit("@", 1)[-1] in (d,) or e.rsplit("@", 1)[-1].endswith("." + d) else 1, e))
    return found[:5]


# --- DNS (Android-safe: UDP + DoH فقط بدون nslookup) ---
def _encode_dns_name(name: str) -> bytes:
    out = b""
    for part in name.rstrip(".").split("."):
        if part:
            b = part.encode("idna")
            out += struct.pack("B", len(b)) + b
    return out + b"\x00"


def _decode_dns_name(msg: bytes, offset: int):
    labels, jumped, next_offset, seen = [], False, offset, set()
    while offset < len(msg):
        length = msg[offset]
        if length == 0:
            offset += 1
            if not jumped:
                next_offset = offset
            break
        if (length & 0xC0) == 0xC0:
            if offset + 1 >= len(msg):
                break
            pointer = ((length & 0x3F) << 8) | msg[offset + 1]
            if not jumped:
                next_offset = offset + 2
            jumped = True
            if pointer in seen:
                break
            seen.add(pointer)
            offset = pointer
            continue
        offset += 1
        if offset + length > len(msg):
            break
        labels.append(msg[offset:offset + length].decode("utf-8", "ignore"))
        offset += length
        if not jumped:
            next_offset = offset
    return ".".join(labels), next_offset


def _query_dns_udp(domain: str, qtype: int, server: str, timeout: int = 4):
    txid = random.randint(0, 0xFFFF)
    pkt = struct.pack(">HHHHHH", txid, 0x0100, 1, 0, 0, 0) + _encode_dns_name(domain) + struct.pack(">HH", qtype, 1)
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.settimeout(timeout)
    try:
        sock.sendto(pkt, (server, 53))
        data, _ = sock.recvfrom(4096)
    finally:
        sock.close()
    if len(data) < 12:
        return [], False
    rxid, flags, qdcount, ancount, _, _ = struct.unpack(">HHHHHH", data[:12])
    if rxid != txid:
        return [], False
    nxdomain = (flags & 0x000F) == 3
    offset = 12
    for _ in range(qdcount):
        _, offset = _decode_dns_name(data, offset)
        offset += 4
    res = []
    for _ in range(ancount):
        _, offset = _decode_dns_name(data, offset)
        if offset + 10 > len(data):
            break
        rtype, _, _, rdlen = struct.unpack(">HHIH", data[offset:offset + 10])
        offset += 10
        start = offset
        if rtype == qtype and offset + rdlen <= len(data):
            if qtype == 1 and rdlen == 4:
                res.append(socket.inet_ntoa(data[offset:offset + 4]))
            elif qtype in (2, 5):
                host, _ = _decode_dns_name(data, offset)
                if host:
                    res.append(host.rstrip("."))
            elif qtype == 15 and rdlen >= 3:
                host, _ = _decode_dns_name(data, offset + 2)
                if host:
                    res.append(host.rstrip("."))
        offset = start + rdlen
    return res, nxdomain


def _query_dns_doh(domain: str, qtype_name: str, timeout: int = 4):
    for tpl in ("https://dns.google/resolve?name={}&type={}", "https://cloudflare-dns.com/dns-query?name={}&type={}"):
        try:
            req = urllib.request.Request(
                tpl.format(urllib.parse.quote(domain), qtype_name),
                headers={"Accept": "application/dns-json", "User-Agent": "DomainScoutPro/2.0"},
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8", "ignore"))
            if data.get("Status") == 3:
                return [], True
            out = []
            for ans in data.get("Answer", []) or []:
                d = str(ans.get("data", "")).strip().rstrip(".")
                if qtype_name == "MX" and " " in d:
                    d = d.split(None, 1)[1]
                if d:
                    out.append(d)
            if out:
                return out, False
        except Exception:
            continue
    return [], False


def dns_lookup(domain: str, qtype: int, qtype_name: str, timeout: int = 4):
    for srv in ("8.8.8.8", "1.1.1.1"):
        try:
            vals, nx = _query_dns_udp(domain, qtype, srv, timeout=timeout)
            if vals or nx:
                return vals, nx
        except Exception:
            continue
    return _query_dns_doh(domain, qtype_name, timeout=timeout)


def get_dns_info(domain: str, timeout: int = 4) -> dict:
    info = {"a": [], "ns": [], "mx": [], "nxdomain": False}
    a_vals, a_nx = dns_lookup(domain, 1, "A", timeout)
    info["a"] = sorted(set(a_vals))
    if a_nx:
        info["nxdomain"] = True
        info["a"] = []
    ns_vals, _ = dns_lookup(domain, 2, "NS", timeout)
    info["ns"] = sorted(set(ns_vals))
    mx_vals, _ = dns_lookup(domain, 15, "MX", timeout)
    info["mx"] = sorted(set(m.strip().rstrip(".") for m in mx_vals if "." in m))
    return info


def check_tlds_taken(domain: str, timeout: int = 3) -> list[str]:
    """ميزة Pro: تفحص الامتدادات المحجوزة لنفس الاسم كمؤشر للطلب التجاري."""
    sld = domain.split(".")[0]
    taken = []
    for tld in POPULAR_TLDS:
        candidate = f"{sld}.{tld}"
        vals, nx = dns_lookup(candidate, 2, "NS", timeout=timeout)
        if vals and not nx:
            taken.append("." + tld)
    return taken


# --- WHOIS ---
def _whois_query(server: str, query: str, timeout: int = 8) -> str:
    sock = socket.create_connection((server, 43), timeout=timeout)
    try:
        sock.sendall((query + "\r\n").encode("utf-8", "ignore"))
        chunks = []
        sock.settimeout(timeout)
        while sum(len(c) for c in chunks) < 150_000:
            try:
                data = sock.recv(4096)
            except socket.timeout:
                break
            if not data:
                break
            chunks.append(data)
    finally:
        sock.close()
    return b"".join(chunks).decode("utf-8", "ignore")


def _parse_date(raw: str):
    if not raw:
        return None
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", raw)
    if m:
        try:
            return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)), tzinfo=timezone.utc)
        except Exception:
            pass
    return None


def _first_val(text: str, keys: list[str]) -> str:
    for key in keys:
        m = re.search(rf"^{re.escape(key)}\s*:\s*(.+)$", text, re.I | re.M)
        if m and m.group(1).strip():
            return m.group(1).strip()
    return ""


def get_whois(domain: str, timeout: int = 8) -> dict:
    out = {"registrar": "", "created": None, "expires": None, "status": [], "nameservers": [], "raw_found": False, "error": "", "emails": []}
    tld = domain.rsplit(".", 1)[-1] if "." in domain else ""
    try:
        server = ""
        try:
            iana = _whois_query("whois.iana.org", tld, timeout=timeout)
            m = re.search(r"^whois:\s*(\S+)", iana, re.I | re.M)
            if m:
                server = m.group(1).strip()
        except Exception:
            pass
        if tld in ("com", "net") and not server:
            server = "whois.verisign-grs.com"
        if not server:
            out["error"] = "No WHOIS server"
            return out
        q = ("=" + domain) if tld in ("com", "net") else domain
        text = _whois_query(server, q, timeout=timeout)
        m2 = re.search(r"Whois Server:\s*(\S+)", text, re.I)
        if m2 and m2.group(1).lower() != server.lower():
            try:
                t2 = _whois_query(m2.group(1).strip(), domain, timeout=timeout)
                if t2 and "no match" not in t2[:500].lower():
                    text = t2
            except Exception:
                pass
        low = text.lower()[:800]
        if any(p in low for p in ("no match", "not found", "no data found", "domain not found")):
            return out
        out["raw_found"] = True
        out["registrar"] = _first_val(text, ["Registrar", "Sponsoring Registrar"])[:60]
        out["created"] = _parse_date(_first_val(text, ["Creation Date", "Created On", "Created"]))
        out["expires"] = _parse_date(_first_val(text, ["Registry Expiry Date", "Registrar Registration Expiration Date", "Expiration Date", "Expiry Date"]))
        out["status"] = sorted(set(s.strip() for s in re.findall(r"^Domain Status:\s*(.+)$", text, re.I | re.M)))
        out["nameservers"] = sorted(set(s.strip().lower().rstrip(".") for s in re.findall(r"^Name Server:\s*(\S+)", text, re.I | re.M)))
        out["emails"] = extract_emails(text, domain)
    except Exception as e:
        out["error"] = str(e)
    return out


# --- HTTP ---
class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _fetch_one(url: str, ua: str, timeout: int = 8):
    opener = urllib.request.build_opener(_NoRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "text/html,*/*"})
    with opener.open(req, timeout=timeout) as resp:
        return resp.getcode(), resp.headers, resp.read(100_000).decode("utf-8", "ignore")


def fetch_http(domain: str, timeout: int = 8) -> dict:
    out = {"http_code": None, "final_url": "", "title": "", "body_lower": "", "text_len": 0, "redirect_to": "", "emails": [], "error": ""}
    for start_url in (f"https://{domain}", f"https://www.{domain}", f"http://{domain}"):
        url = start_url
        for _ in range(5):
            redirected = False
            for ua in USER_AGENTS:
                try:
                    code, headers, html = _fetch_one(url, ua, timeout=timeout)
                    out["http_code"] = code
                    out["final_url"] = url
                    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
                    if m:
                        out["title"] = re.sub(r"\s+", " ", m.group(1)).strip()[:120]
                    txt = re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", html, flags=re.I | re.S)
                    txt = re.sub(r"\s+", " ", txt)
                    out["text_len"] = len(txt)
                    out["body_lower"] = txt[:6000].lower()
                    out["emails"] = extract_emails(html, domain)
                    host = (urllib.parse.urlparse(url).hostname or "").lower().removeprefix("www.")
                    if host and host != domain.removeprefix("www."):
                        out["redirect_to"] = host
                    return out
                except urllib.error.HTTPError as e:
                    if e.code in (301, 302, 303, 307, 308) and e.headers and e.headers.get("Location"):
                        url = urllib.parse.urljoin(url, e.headers.get("Location"))
                        redirected = True
                        break
                    out["http_code"] = e.code
                    out["final_url"] = url
                    if e.code in (401, 403):
                        return out
                    break
                except Exception as e:
                    out["error"] = str(e)
                    continue
            if not redirected:
                break
    return out


# --- مؤشر القيمة الاستثمارية (Flip Score 0-100) ---
def calculate_flip_score(domain: str, created_dt, tlds_taken: list[str], status: str) -> tuple[int, str]:
    sld, tld = domain.rsplit(".", 1)
    score = 35
    # 1. الامتداد
    if tld == "com":
        score += 22
    elif tld in ("ai", "io"):
        score += 18
    elif tld in ("co", "org", "net"):
        score += 10
    else:
        score += 4
    # 2. الطول والنظافة
    if len(sld) <= 6:
        score += 18
    elif len(sld) <= 10:
        score += 12
    elif len(sld) <= 15:
        score += 6
    else:
        score -= 8
    if "-" in sld:
        score -= 15
    if any(c.isdigit() for c in sld):
        score -= 12
    # 3. عمر الدومين
    if created_dt:
        age_years = max(0, (datetime.now(timezone.utc) - created_dt).days // 365)
        score += min(15, age_years * 2)
    # 4. الطلب التجاري (عدد الامتدادات المحجوزة)
    score += min(18, len(tlds_taken) * 3)

    score = max(5, min(99, score))
    # Unknown/Invalid means WHOIS and the website could not be read: the data
    # behind the score is missing, so do not label it a strong opportunity.
    if status in ("Unknown", "Invalid"):
        score = min(score, 25)
    if score >= 80:
        tier = "Premium Gem"
    elif score >= 62:
        tier = "Strong Flip"
    elif score >= 45:
        tier = "Moderate"
    else:
        tier = "Low Demand"
    return score, tier


# --- مولّد رسالة البيع الاحترافية (Outbound Cold Pitch) ---
def build_outbound_pitch(target_domain: str, your_domain: str = "") -> tuple[str, str]:
    offer_domain = your_domain.strip() or target_domain
    subject = f"Quick question about {offer_domain}"
    body = (
        f"Hi there,\n\n"
        f"I came across your website ({target_domain}) and noticed the great work your team is doing.\n\n"
        f"I'm reaching out because the exact-match domain {offer_domain} is currently available for acquisition. "
        f"It could be a strong brand upgrade to help capture direct type-in traffic and boost credibility.\n\n"
        f"Would you be open to discussing a straightforward transfer?\n\n"
        f"Best regards,\n"
    )
    return subject, body


def check_domain(domain: str, opts: dict | None = None) -> dict:
    opts = opts or {}
    timeout = int(opts.get("timeout", 8))
    do_tlds = opts.get("do_tlds", True)
    domain = normalize_domain(domain)
    now = datetime.now(timezone.utc)

    res = {
        "domain": domain, "status": "Unknown", "http_code": "", "title": "",
        "registrar": "", "created": "", "expires": "", "days_left": "",
        "redirect_to": "", "emails": "", "note": "",
        "tlds_taken": [], "flip_score": 0, "flip_tier": "",
        "register_url": AFFILIATE_REGISTER_URL.format(domain=urllib.parse.quote(domain)),
        "market_url": AFFILIATE_MARKET_URL.format(domain=urllib.parse.quote(domain)),
    }
    if not DOMAIN_RE.match(domain):
        res["status"] = "Invalid"
        res["note"] = "Bad domain format"
        return res

    dns = get_dns_info(domain, timeout=min(5, timeout))
    whois = get_whois(domain, timeout=timeout)
    http = fetch_http(domain, timeout=timeout)

    res["registrar"] = whois.get("registrar", "")
    if whois.get("created"):
        res["created"] = whois["created"].strftime("%Y-%m-%d")
    if whois.get("expires"):
        res["expires"] = whois["expires"].strftime("%Y-%m-%d")
        res["days_left"] = str((whois["expires"] - now).days)
    if http.get("http_code") is not None:
        res["http_code"] = str(http["http_code"])
    res["title"] = http.get("title", "")
    res["redirect_to"] = http.get("redirect_to", "")

    emails = list(dict.fromkeys((http.get("emails") or []) + (whois.get("emails") or [])))
    if not emails and http.get("http_code") == 200:
        base = (http.get("final_url") or f"https://{domain}").rstrip("/")
        for path in CONTACT_PATHS[:2]:
            try:
                c, _, h = _fetch_one(base + path, USER_AGENTS[0], timeout=4)
                if c == 200:
                    emails = extract_emails(h, domain)
                    if emails:
                        break
            except Exception:
                continue
    if emails:
        res["emails"] = ", ".join(emails[:3])
    elif dns.get("mx") and not res["redirect_to"]:
        res["emails"] = f"info@{domain} (?)"

    # تصنيف الحالة
    ns_joined = " ".join(dns.get("ns", []) + whois.get("nameservers", [])).lower()
    parking_ns = next((p for p in PARKING_NS if p in ns_joined), "")
    final_url = (http.get("final_url") or "").lower()
    marketplace = next((m for m in MARKETPLACES if m in final_url), "")
    hay = f"{http.get('title','')} {http.get('body_lower','')} {final_url}".lower()
    sale_hit = next((k for k in SALE_KEYWORDS if k in hay), "")
    parking_hit = next((k for k in PARKING_KEYWORDS if k in hay), "")
    status_str = " ".join(whois.get("status", [])).lower()
    expired_flag = any(s in status_str for s in ("redemptionperiod", "pendingdelete"))

    if (whois.get("expires") and whois["expires"] < now) or expired_flag:
        res["status"] = "Expired"
        res["note"] = f"Expired ({res['expires'] or 'redemption'})"
    elif not whois.get("raw_found") and not whois.get("error") and not dns.get("a") and not dns.get("ns"):
        res["status"] = "Available"
        res["note"] = "Available to register!"
    elif sale_hit or marketplace or any(p in ns_joined for p in ("afternic", "sedo", "dan.com", "atom", "hugedomains")):
        res["status"] = "For Sale"
        res["note"] = f"Listed: {sale_hit or marketplace or parking_ns}"
    elif parking_ns or parking_hit:
        res["status"] = "Parked"
        res["note"] = f"Parked ({parking_ns or parking_hit})"
    elif http.get("http_code") in (200, 301, 302, 401, 403):
        res["status"] = "Developed"
        res["note"] = f"Live site (HTTP {http['http_code']})"
    else:
        res["status"] = "Unknown"
        res["note"] = http.get("error") or whois.get("error") or "No response"

    tlds_taken = check_tlds_taken(domain) if do_tlds else []
    res["tlds_taken"] = tlds_taken
    score, tier = calculate_flip_score(domain, whois.get("created"), tlds_taken, res["status"])
    res["flip_score"] = score
    res["flip_tier"] = tier
    return res


def export_results_csv_text(rows: list[dict]) -> str:
    buf = io.StringIO()
    fields = ["domain", "status", "flip_score", "flip_tier", "tlds_taken", "http_code", "registrar", "created", "expires", "days_left", "redirect_to", "emails", "note"]
    w = csv.DictWriter(buf, fieldnames=fields)
    w.writeheader()
    for r in rows:
        row = {k: r.get(k, "") for k in fields}
        row["tlds_taken"] = " ".join(r.get("tlds_taken", []))
        w.writerow(row)
    return buf.getvalue()
