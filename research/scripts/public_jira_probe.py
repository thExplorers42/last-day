#!/usr/bin/env python3
"""Polite, read-only, anonymous measurement of "ghost ownership" on public Jira sites.

Ghost ownership = a project lead, component lead or open issue that still points at an
account Jira reports as inactive (active == false).

Always run in isolated mode, e.g.
    python3 -I public_jira_probe.py preflight apache mongodb
    python3 -I public_jira_probe.py probe apache
    python3 -I public_jira_probe.py components apache [--paged] [--sample N]
    python3 -I public_jira_probe.py leads apache
    python3 -I public_jira_probe.py search apache
    python3 -I public_jira_probe.py summarize

Rules enforced in code (not just by convention):
  * HTTP GET only, anonymous: no cookies are kept, no auth header is ever sent.
  * >= 1.1 s between two requests to the same host (more if robots.txt sets Crawl-delay),
    enforced across processes with a per-host lock file.
  * Hard cap of 1,500 requests in total across every run (a locked counter file).
  * robots.txt is checked for every URL (Allow/Disallow with * and $, longest match wins).
  * HTTP 403 or 429 marks the host as blocked; it is never contacted again.
  * Redirects are not followed automatically (so a login redirect is seen, not obeyed).
  * No personal data is written: every user object is reduced to
    {active, has_active_field, accountType, h} where h is a salted hash of the account key,
    used only to count distinct accounts. The salt lives in raw/public-jira/.salt.
"""
import datetime as dt
import fcntl
import gzip
import hashlib
import json
import os
import random
import re
import secrets
import ssl
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))
RAW = os.path.join(APP, "research", "raw", "public-jira")

UA_TOKEN = "aggregate-jira-research"
UA = UA_TOKEN + "/0.1 (read-only aggregate counts; anonymous; max 1 request/s)"
MIN_INTERVAL = 1.1          # seconds between requests to one host
GLOBAL_CAP = 1500           # total requests across all runs
MAX_BODY = 40 * 1024 * 1024  # refuse bodies bigger than 40 MB

INSTANCES = {
    # From the brief
    "apache": "https://issues.apache.org/jira",
    "mongodb": "https://jira.mongodb.org",
    "qt": "https://bugreports.qt.io",
    "redhat": "https://issues.redhat.com",
    "atlassian": "https://jira.atlassian.com",
    "mariadb": "https://jira.mariadb.org",
    "moodle": "https://tracker.moodle.org",
    "xwiki": "https://jira.xwiki.org",
    "whamcloud": "https://jira.whamcloud.com",
    "hl7": "https://jira.hl7.org",
    "jenkins": "https://issues.jenkins.io",
    "sakai": "https://jira.sakaiproject.org",
    "sakai-cloud": "https://sakaiproject.atlassian.net",
    # Extra candidates believed to be public (verified by preflight before use)
    "openjdk": "https://bugs.openjdk.org",
    "couchbase": "https://issues.couchbase.com",
    "openmrs": "https://issues.openmrs.org",
    "ecosystem": "https://ecosystem.atlassian.net",
    "hibernate": "https://hibernate.atlassian.net",
    "sonarsource": "https://sonarsource.atlassian.net",
    "percona": "https://perconadev.atlassian.net",
    # Second batch of candidates (still self-hosted Data Center as far as we knew)
    "nuxeo": "https://jira.nuxeo.com",
    "dhis2": "https://jira.dhis2.org",
    "ecmwf": "https://jira.ecmwf.int",
    "opennms": "https://issues.opennms.org",
    "lyrasis": "https://jira.lyrasis.org",
    "qos": "https://jira.qos.ch",
    "pentaho": "https://jira.pentaho.com",
    "camunda": "https://jira.camunda.com",
    "exo": "https://jira.exoplatform.org",
    "magnolia": "https://jira.magnolia-cms.com",
    "onap": "https://jira.onap.org",
    "liferay": "https://issues.liferay.com",
    "reactos": "https://jira.reactos.org",
}

# Overrides written by the operator after preflight (e.g. a redirect to a new base URL).
OVERRIDES_FILE = os.path.join(RAW, "_base_overrides.json")


class HostBlocked(Exception):
    pass


class BudgetExhausted(Exception):
    pass


class RobotsDisallowed(Exception):
    pass


# ----------------------------------------------------------------------------- utilities
def now_utc():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def ensure_dir(p):
    os.makedirs(p, exist_ok=True)
    return p


def base_url(iid):
    over = load_json(OVERRIDES_FILE, {})
    return over.get(iid, INSTANCES[iid]).rstrip("/")


def load_json(path, default=None):
    try:
        with open(path) as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save(iid, name, obj):
    d = ensure_dir(os.path.join(RAW, iid))
    path = os.path.join(d, name + ".json")
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, indent=1, sort_keys=False)
    os.replace(tmp, path)
    return path


def load(iid, name, default=None):
    return load_json(os.path.join(RAW, iid, name + ".json"), default)


class FileLock:
    def __init__(self, path):
        self.path = path

    def __enter__(self):
        ensure_dir(os.path.dirname(self.path))
        self.fd = os.open(self.path, os.O_RDWR | os.O_CREAT, 0o644)
        fcntl.flock(self.fd, fcntl.LOCK_EX)
        return self

    def read(self):
        os.lseek(self.fd, 0, 0)
        return os.read(self.fd, 1 << 20).decode().strip()

    def write(self, text):
        os.lseek(self.fd, 0, 0)
        os.ftruncate(self.fd, 0)
        os.write(self.fd, text.encode())

    def __exit__(self, *exc):
        fcntl.flock(self.fd, fcntl.LOCK_UN)
        os.close(self.fd)


def take_budget():
    with FileLock(os.path.join(RAW, "_request_count")) as lk:
        txt = lk.read()
        n = int(txt) if txt else 0
        if n >= GLOBAL_CAP:
            raise BudgetExhausted(f"global cap of {GLOBAL_CAP} requests reached")
        lk.write(str(n + 1))
        return n + 1


def requests_used():
    try:
        with open(os.path.join(RAW, "_request_count")) as f:
            return int(f.read().strip() or 0)
    except FileNotFoundError:
        return 0


def blocked_hosts():
    return load_json(os.path.join(RAW, "_blocked.json"), {})


def block_host(host, status, url):
    with FileLock(os.path.join(RAW, "_blocked.lock")):
        b = blocked_hosts()
        b[host] = {"status": status, "url": url, "ts_utc": now_utc()}
        with open(os.path.join(RAW, "_blocked.json"), "w") as f:
            json.dump(b, f, indent=1)


def log_request(rec):
    with FileLock(os.path.join(RAW, "_requests.lock")):
        with open(os.path.join(RAW, "_requests.jsonl"), "a") as f:
            f.write(json.dumps(rec) + "\n")


# ----------------------------------------------------------------------------- robots.txt
def parse_robots(text):
    """Return (rules, crawl_delay) for our user agent (specific group, else '*')."""
    groups, agents, rules, in_rules = [], [], [], False
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].strip()
        if ":" not in line:
            continue
        k, v = (s.strip() for s in line.split(":", 1))
        k = k.lower()
        if k == "user-agent":
            if in_rules:
                groups.append((agents, rules))
                agents, rules, in_rules = [], [], False
            agents.append(v.lower())
        elif k in ("allow", "disallow", "crawl-delay"):
            in_rules = True
            rules.append((k, v))
    if agents:
        groups.append((agents, rules))
    specific = [r for a, r in groups if any(x not in ("*", "") and UA_TOKEN.startswith(x) for x in a)]
    chosen = specific or [r for a, r in groups if "*" in a]
    merged = [x for r in chosen for x in r]
    delay = None
    for k, v in merged:
        if k == "crawl-delay":
            try:
                delay = max(delay or 0.0, float(v))
            except ValueError:
                pass
    return [(k, v) for k, v in merged if k in ("allow", "disallow")], delay


def robots_allows(rules, path_and_query):
    best = None  # (pattern length, allow?)
    for k, pat in rules:
        if pat == "":
            continue  # empty Disallow = allow everything
        rx = "^" + re.escape(pat).replace(r"\*", ".*")
        if rx.endswith(r"\$"):
            rx = rx[:-2] + "$"
        if re.match(rx, path_and_query):
            cand = (len(pat), k == "allow")
            if best is None or cand[0] > best[0] or (cand[0] == best[0] and cand[1]):
                best = cand
    return True if best is None else best[1]


_ROBOTS = {}


def robots_for(host):
    """Load the cached robots.txt for host, fetching it once if needed."""
    if host in _ROBOTS:
        return _ROBOTS[host]
    path = os.path.join(RAW, "_robots", host + ".json")
    rec = load_json(path)
    if rec is None:
        # RFC 9309: follow up to five redirects when fetching robots.txt.
        url, chain = f"https://{host}/robots.txt", []
        for _ in range(6):
            r = http_get(url, robots_check=False, accept="text/plain,*/*")
            chain.append({"url": url, "status": r["status"]})
            if r["status"] in (301, 302, 303, 307, 308) and r["location"] and len(chain) <= 5:
                url = urllib.parse.urljoin(url, r["location"])
                continue
            break
        text = r["body"].decode("utf-8", "replace") if r["status"] == 200 else ""
        rec = {"host": host, "fetched_utc": now_utc(), "status": r["status"], "chain": chain, "text": text[:20000]}
        ensure_dir(os.path.dirname(path))
        with open(path, "w") as f:
            json.dump(rec, f, indent=1)
    status = rec["status"]
    if status == 200:
        rules, delay = parse_robots(rec["text"])
    elif status is not None and 400 <= status < 500:
        rules, delay = [], None  # RFC 9309: robots.txt unavailable (4xx) -> no restrictions
    else:
        rules, delay = [("disallow", "/")], None  # unreachable (5xx/network) -> assume disallow all
    _ROBOTS[host] = (rules, delay, status)
    return _ROBOTS[host]


# ----------------------------------------------------------------------------- HTTP
class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_OPENER = urllib.request.build_opener(
    _NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context())
)


def _read_capped(fp):
    chunks, total = [], 0
    while True:
        b = fp.read(65536)
        if not b:
            break
        total += len(b)
        if total > MAX_BODY:
            raise IOError("response body over cap")
        chunks.append(b)
    return b"".join(chunks)


def http_get(url, params=None, robots_check=True, accept="application/json", iid=None):
    if params:
        url = url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params, quote_via=urllib.parse.quote)
    parts = urllib.parse.urlsplit(url)
    host = parts.netloc
    if host in blocked_hosts():
        raise HostBlocked(host)
    delay = None
    if robots_check:
        rules, delay, _ = robots_for(host)
        pq = parts.path + ("?" + parts.query if parts.query else "")
        if not robots_allows(rules, pq):
            log_request({"ts_utc": now_utc(), "iid": iid, "url": url, "status": "robots-disallowed", "sent": False})
            raise RobotsDisallowed(pq)
    interval = max(MIN_INTERVAL, delay or 0.0)
    with FileLock(os.path.join(RAW, "_hosts", host + ".lock")) as gate:
        last = gate.read()
        wait = (float(last) if last else 0.0) + interval - time.time()
        if wait > 0:
            time.sleep(wait)
        n = take_budget()
        t0 = time.time()
        status, headers, body, err = None, {}, b"", None
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept, "Accept-Encoding": "gzip"})
        try:
            with _OPENER.open(req, timeout=90) as resp:
                status, headers = resp.status, dict(resp.headers)
                body = _read_capped(resp)
        except urllib.error.HTTPError as e:
            status, headers = e.code, dict(e.headers or {})
            try:
                body = _read_capped(e)
            except Exception:  # noqa: BLE001
                body = b""
        except Exception as e:  # noqa: BLE001  (DNS, TLS, timeout)
            err = f"{type(e).__name__}: {e}"
        finally:
            gate.write(repr(time.time()))
    if body and headers.get("Content-Encoding", headers.get("content-encoding", "")) == "gzip":
        try:
            body = gzip.decompress(body)
        except OSError:
            pass
    log_request({
        "n": n, "ts_utc": now_utc(), "iid": iid, "url": url, "status": status, "error": err,
        "bytes": len(body), "ms": int((time.time() - t0) * 1000),
        "location": headers.get("Location") or headers.get("location"),
    })
    if status in (403, 429):
        block_host(host, status, url)
        raise HostBlocked(f"{host} answered HTTP {status} for {url}")
    if status == 405 and b"Human Verification" in body[:4000]:
        # A bot-protection challenge page: treat exactly like a block, never try to get around it.
        block_host(host, "405-human-verification", url)
        raise HostBlocked(f"{host} answered HTTP 405 'Human Verification' (bot challenge) for {url}")
    return {"status": status, "headers": headers, "body": body, "error": err, "url": url,
            "location": headers.get("Location") or headers.get("location")}


def as_json(r):
    try:
        return json.loads(r["body"].decode("utf-8"))
    except Exception:  # noqa: BLE001
        return None


# ----------------------------------------------------------------------------- privacy
_SALT = None


def salt():
    global _SALT
    if _SALT is None:
        p = os.path.join(RAW, ".salt")
        if not os.path.exists(p):
            ensure_dir(RAW)
            with open(p, "w") as f:
                f.write(secrets.token_hex(16))
        with open(p) as f:
            _SALT = f.read().strip()
    return _SALT


def user_summary(iid, u):
    """Reduce a Jira user object to non-identifying fields."""
    if not u or not isinstance(u, dict):
        return None
    ident = u.get("accountId") or u.get("key") or u.get("name") or ""
    h = hashlib.sha256(f"{salt()}|{iid}|{ident}".encode()).hexdigest()[:16] if ident else None
    return {
        "active": u.get("active"),
        "has_active_field": "active" in u,
        "accountType": u.get("accountType"),  # Cloud only: atlassian | app | customer
        "h": h,
    }


# ----------------------------------------------------------------------------- steps
def preflight(iid):
    base = base_url(iid)
    host = urllib.parse.urlsplit(base).netloc
    rec = {"instance": iid, "base": base, "ts_start_utc": now_utc()}
    try:
        rules, delay, rstatus = robots_for(host)
        rec["robots"] = {
            "status": rstatus,
            "crawl_delay": delay,
            "rules_for_us": rules,
            "allows_rest_search": robots_allows(rules, urllib.parse.urlsplit(base).path + "/rest/api/2/search?jql=x"),
            "allows_rest_project": robots_allows(rules, urllib.parse.urlsplit(base).path + "/rest/api/2/project"),
        }
        r = http_get(base + "/rest/api/2/serverInfo", iid=iid)
        rec["serverInfo_status"] = r["status"]
        rec["serverInfo_error"] = r["error"]
        rec["serverInfo_location"] = r["location"]
        si = as_json(r) if r["status"] == 200 else None
        if si:
            rec["serverInfo"] = {k: si.get(k) for k in (
                "baseUrl", "version", "versionNumbers", "deploymentType", "buildNumber", "buildDate", "serverTitle")}
        else:
            rec["serverInfo_body_head"] = r["body"][:300].decode("utf-8", "replace")
    except (HostBlocked, RobotsDisallowed, BudgetExhausted) as e:
        rec["stopped"] = f"{type(e).__name__}: {e}"
    rec["ts_end_utc"] = now_utc()
    save(iid, "preflight", rec)
    return rec


def is_cloud(iid):
    pf = load(iid, "preflight", {})
    return (pf.get("serverInfo") or {}).get("deploymentType") == "Cloud"


def fetch_projects(iid):
    base = base_url(iid)
    out = {"instance": iid, "ts_utc": now_utc(), "projects": []}
    raw_projects = []
    if is_cloud(iid):
        out["endpoint"] = "GET /rest/api/2/project/search?expand=lead&maxResults=100&startAt=N"
        start = 0
        while True:
            r = http_get(base + "/rest/api/2/project/search",
                         {"expand": "lead", "maxResults": 100, "startAt": start}, iid=iid)
            j = as_json(r)
            if r["status"] != 200 or not isinstance(j, dict):
                out["error"] = {"status": r["status"], "body_head": r["body"][:300].decode("utf-8", "replace")}
                break
            raw_projects += j.get("values", [])
            if j.get("isLast", True) or not j.get("values"):
                break
            start += len(j["values"])
    else:
        out["endpoint"] = "GET /rest/api/2/project?expand=lead"
        r = http_get(base + "/rest/api/2/project", {"expand": "lead"}, iid=iid)
        j = as_json(r)
        if r["status"] == 200 and isinstance(j, list):
            raw_projects = j
        else:
            out["error"] = {"status": r["status"], "body_head": r["body"][:300].decode("utf-8", "replace")}
    for p in raw_projects:
        out["projects"].append({
            "id": p.get("id"),
            "key": p.get("key"),
            "name": p.get("name"),
            "projectTypeKey": p.get("projectTypeKey"),
            "archived": p.get("archived"),
            "category": (p.get("projectCategory") or {}).get("name"),
            "lead": user_summary(iid, p.get("lead")),
        })
    out["count"] = len(out["projects"])
    save(iid, "projects", out)
    return out


def probe(iid):
    """Capability checks: inactiveUsers() JQL support and the paged component endpoint."""
    base = base_url(iid)
    rec = {"instance": iid, "ts_utc": now_utc()}
    jql = "assignee in inactiveUsers()"
    try:
        if is_cloud(iid):
            r = http_get(base + "/rest/api/2/search", {"jql": jql, "maxResults": 0}, iid=iid)
            rec["v2_search"] = {"status": r["status"], "body_head": r["body"][:400].decode("utf-8", "replace")}
            r = http_get(base + "/rest/api/3/search/jql", {"jql": jql, "maxResults": 1, "fields": "id"}, iid=iid)
            rec["v3_search_jql"] = {"status": r["status"], "body_head": r["body"][:400].decode("utf-8", "replace")}
        else:
            r = http_get(base + "/rest/api/2/search", {"jql": jql, "maxResults": 0}, iid=iid)
            j = as_json(r) or {}
            rec["inactiveUsers"] = {"status": r["status"], "total": j.get("total"),
                                    "errorMessages": j.get("errorMessages")}
            r = http_get(base + "/rest/api/2/component/page", {"maxResults": 2, "startAt": 0}, iid=iid)
            j = as_json(r)
            sample_keys = None
            if isinstance(j, dict) and j.get("values"):
                sample_keys = sorted(j["values"][0].keys())
            rec["component_page"] = {"status": r["status"], "total": (j or {}).get("total") if isinstance(j, dict) else None,
                                     "maxResults": (j or {}).get("maxResults") if isinstance(j, dict) else None,
                                     "value_fields": sample_keys}
    except (HostBlocked, RobotsDisallowed, BudgetExhausted) as e:
        rec["stopped"] = f"{type(e).__name__}: {e}"
    save(iid, "probe", rec)
    return rec


def component_summary(iid, c, project_key=None):
    lead = c.get("lead")
    return {
        "project": c.get("project") or project_key,
        "id": c.get("id"),
        "name": c.get("name"),
        "archived": c.get("archived"),
        "lead": user_summary(iid, lead),
        "assigneeType": c.get("assigneeType"),
        "realAssigneeType": c.get("realAssigneeType"),
        "isAssigneeTypeValid": c.get("isAssigneeTypeValid"),
        "assignee": user_summary(iid, c.get("assignee")),
        "realAssignee": user_summary(iid, c.get("realAssignee")),
        "fields_present": sorted(k for k in c.keys() if k not in ("self", "leadUserName", "description")),
    }


def fetch_components(iid, paged=False, sample=None, seed=20261221, page_size=100):
    base = base_url(iid)
    projects = load(iid, "projects")["projects"]
    fname = "components_page" if paged else "components"
    prev = load(iid, fname) or {}
    out = {"instance": iid, "ts_utc": now_utc(), "components": [], "projects_checked": [],
           "mode": "paged" if paged else "per-project", "errors": []}
    if paged:
        out["endpoint"] = f"GET /rest/api/2/component/page?maxResults={page_size}&startAt=N"
        start = 0
        while True:
            r = http_get(base + "/rest/api/2/component/page", {"maxResults": page_size, "startAt": start}, iid=iid)
            j = as_json(r)
            if r["status"] != 200 or not isinstance(j, dict):
                out["errors"].append({"status": r["status"], "startAt": start})
                break
            vals = j.get("values", [])
            out["components"] += [component_summary(iid, c) for c in vals]
            out["page_total"] = j.get("total")
            if j.get("isLast", False) or not vals:
                break
            start += len(vals)
            save(iid, fname, out)
        out["projects_checked"] = sorted({c["project"] for c in out["components"] if c["project"]})
        out["projects_population"] = len(projects)
    else:
        keys = [p["key"] for p in projects]
        if sample and sample < len(keys):
            rnd = random.Random(seed)
            keys = sorted(rnd.sample(keys, sample))
            out["sample"] = {"size": sample, "seed": seed, "population": len(projects)}
        out["endpoint"] = "GET /rest/api/2/project/{key}/components"
        done = {k for k in prev.get("projects_checked", [])} if prev.get("mode") == "per-project" else set()
        if done:
            out["components"] = [c for c in prev["components"]]
            out["projects_checked"] = sorted(done)
            out["errors"] = prev.get("errors", [])
            out["resumed_from"] = prev.get("ts_utc")
        for k in keys:
            if k in done:
                continue
            r = http_get(base + "/rest/api/2/project/" + urllib.parse.quote(k) + "/components", iid=iid)
            j = as_json(r)
            if r["status"] == 200 and isinstance(j, list):
                out["components"] += [component_summary(iid, c, k) for c in j]
                out["projects_checked"].append(k)
            else:
                out["errors"].append({"project": k, "status": r["status"]})
            if len(out["projects_checked"]) % 25 == 0:
                save(iid, "components", out)
        out["projects_population"] = len(projects)
    out["count"] = len(out["components"])
    save(iid, fname, out)
    return out


def fetch_lead_details(iid, cap=60):
    """For projects whose lead is inactive: what is the project's default assignee setting?"""
    base = base_url(iid)
    projects = load(iid, "projects")["projects"]
    targets = [p["key"] for p in projects if p["lead"] and p["lead"]["active"] is False]
    out = {"instance": iid, "ts_utc": now_utc(), "endpoint": "GET /rest/api/2/project/{key}",
           "targets": len(targets), "checked": [], "cap": cap}
    for k in targets[:cap]:
        r = http_get(base + "/rest/api/2/project/" + urllib.parse.quote(k), iid=iid)
        j = as_json(r)
        if r["status"] == 200 and isinstance(j, dict):
            out["checked"].append({"key": k, "assigneeType": j.get("assigneeType"),
                                   "lead": user_summary(iid, j.get("lead")),
                                   "n_components": len(j.get("components") or [])})
        else:
            out["checked"].append({"key": k, "status": r["status"]})
    save(iid, "lead_details", out)
    return out


# --- search -------------------------------------------------------------------------
U_ALL = "resolution is EMPTY"
U_ASSIGNED = "resolution is EMPTY AND assignee is not EMPTY"
U_INACTIVE = "resolution is EMPTY AND assignee in inactiveUsers()"
THRESHOLDS = (90, 365, 730, 1825)


def dc_count(iid, jql):
    r = http_get(base_url(iid) + "/rest/api/2/search", {"jql": jql, "maxResults": 0}, iid=iid)
    j = as_json(r) or {}
    return {"jql": jql, "status": r["status"], "total": j.get("total"), "errorMessages": j.get("errorMessages"),
            "ts_utc": now_utc()}


def cloud_count(iid, jql, page_cap=12):
    """Cloud has no 'total' on GET search/jql; count by paging ids (5,000 per page)."""
    base = base_url(iid)
    total, token, pages = 0, None, 0
    while True:
        params = {"jql": jql, "maxResults": 5000, "fields": "id"}
        if token:
            params["nextPageToken"] = token
        r = http_get(base + "/rest/api/3/search/jql", params, iid=iid)
        j = as_json(r) or {}
        pages += 1
        if r["status"] != 200:
            return {"jql": jql, "status": r["status"], "total": None, "errorMessages": j.get("errorMessages"),
                    "ts_utc": now_utc()}
        total += len(j.get("issues", []))
        token = j.get("nextPageToken")
        if j.get("isLast", True) or not token:
            return {"jql": jql, "status": 200, "total": total, "pages": pages, "ts_utc": now_utc()}
        if pages >= page_cap:
            return {"jql": jql, "status": 200, "total": None, "lower_bound": total, "pages": pages,
                    "ts_utc": now_utc(), "note": "page cap reached; total is a lower bound"}


def age_sample(iid, jql, total, n=200, chunks=5, seed=20261221):
    """Sample `updated` for up to n issues matching jql (all of them if total <= n)."""
    base = base_url(iid)
    cloud = is_cloud(iid)
    vals, offsets = [], []
    if not total:
        return {"jql": jql, "values": [], "offsets": []}
    if cloud:
        # Cloud search/jql has no startAt; take the first n by key (documented as a non-random sample).
        r = http_get(base + "/rest/api/3/search/jql", {"jql": jql + " ORDER BY key ASC", "maxResults": n,
                                                        "fields": "updated"}, iid=iid)
        j = as_json(r) or {}
        vals = [i["fields"]["updated"] for i in j.get("issues", []) if i.get("fields", {}).get("updated")]
        return {"jql": jql, "method": "first n by key (Cloud has no startAt)", "values": vals,
                "ts_utc": now_utc()}
    if total <= n:
        offsets = [0]
        per = n
    else:
        per = n // chunks
        rnd = random.Random(seed)
        offsets = sorted(rnd.sample(range(0, total - per + 1), chunks))
    for off in offsets:
        got = 0
        while got < min(per, total):
            r = http_get(base + "/rest/api/2/search", {"jql": jql + " ORDER BY key ASC", "startAt": off + got,
                                                       "maxResults": per - got, "fields": "updated"}, iid=iid)
            j = as_json(r) or {}
            issues = j.get("issues", [])
            vals += [i["fields"]["updated"] for i in issues if i.get("fields", {}).get("updated")]
            got += len(issues)
            if not issues or r["status"] != 200:
                break
            if total <= n and got >= total:
                break
    return {"jql": jql, "method": "all" if total <= n else f"{len(offsets)} random offsets x {per} (seed {seed})",
            "offsets": offsets, "values": vals, "ts_utc": now_utc()}


def run_search(iid, thresholds=True):
    cloud = is_cloud(iid)
    count = cloud_count if cloud else dc_count
    out = {"instance": iid, "ts_start_utc": now_utc(),
           "endpoint": "GET /rest/api/3/search/jql (paged ids)" if cloud else "GET /rest/api/2/search?maxResults=0 (total)"}
    out["unresolved_all"] = count(iid, U_ALL)
    out["unresolved_assigned"] = count(iid, U_ASSIGNED)
    out["unresolved_inactive"] = count(iid, U_INACTIVE)
    save(iid, "search", out)
    inact_total = out["unresolved_inactive"].get("total")
    if thresholds and not cloud and inact_total is not None:
        out["age_thresholds"] = {}
        for d in THRESHOLDS:
            out["age_thresholds"][str(d)] = {
                "inactive": count(iid, f"{U_INACTIVE} AND updated <= -{d}d"),
                "assigned": count(iid, f"{U_ASSIGNED} AND updated <= -{d}d"),
            }
            save(iid, "search", out)
    if inact_total:
        out["age_sample"] = age_sample(iid, U_INACTIVE, inact_total)
    out["ts_end_utc"] = now_utc()
    save(iid, "search", out)
    return out


# ----------------------------------------------------------------------------- summary
def _pct(a, b):
    return round(100.0 * a / b, 1) if b else None


def _age_days(ts_list, ref):
    out = []
    for s in ts_list:
        try:
            t = dt.datetime.strptime(s[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=dt.timezone.utc)
            # apply the numeric offset (e.g. +0000, -0500, +01:00)
            m = re.search(r"([+-])(\d{2}):?(\d{2})$", s)
            if m:
                sign = 1 if m.group(1) == "+" else -1
                t = t - sign * dt.timedelta(hours=int(m.group(2)), minutes=int(m.group(3)))
            out.append((ref - t).total_seconds() / 86400.0)
        except Exception:  # noqa: BLE001
            pass
    return out


def metrics(iid):
    pf = load(iid, "preflight") or {}
    pr = load(iid, "projects") or {}
    co = load(iid, "components") or {}
    ld = load(iid, "lead_details") or {}
    se = load(iid, "search") or {}
    pb = load(iid, "probe") or {}
    si = pf.get("serverInfo") or {}
    m = {"instance": iid, "base": pf.get("base"), "jira_version": si.get("version"),
         "deployment": si.get("deploymentType")}
    projects = pr.get("projects", [])
    led = [p for p in projects if p.get("lead")]
    m["projects"] = len(projects) if pr else None
    m["projects_ts_utc"] = pr.get("ts_utc")
    m["projects_lead_active_field"] = sum(1 for p in led if p["lead"]["has_active_field"]) if pr else None
    m["projects_lead_inactive"] = sum(1 for p in led if p["lead"]["active"] is False) if pr else None
    m["projects_lead_inactive_pct"] = _pct(m["projects_lead_inactive"] or 0, len(projects)) if pr else None
    m["projects_lead_inactive_distinct_accounts"] = len({p["lead"]["h"] for p in led if p["lead"]["active"] is False}) if pr else None
    checked = [c for c in ld.get("checked", []) if "assigneeType" in c]
    m["inactive_lead_projects_detail_checked"] = len(checked) if ld else None
    m["inactive_lead_projects_default_assignee_project_lead"] = sum(1 for c in checked if c["assigneeType"] == "PROJECT_LEAD") if ld else None
    comps = co.get("components", [])
    if co:
        m["components_mode"] = co.get("mode") + (f" sample {co['sample']['size']}/{co['sample']['population']} projects" if co.get("sample") else "")
        m["components_projects_checked"] = len(co.get("projects_checked", []))
        m["components_ts_utc"] = co.get("ts_utc")
        m["components"] = len(comps)
        with_lead = [c for c in comps if c.get("lead")]
        m["components_with_lead"] = len(with_lead)
        m["components_lead_active_field"] = sum(1 for c in with_lead if c["lead"]["has_active_field"])
        inactive = [c for c in with_lead if c["lead"]["active"] is False]
        m["components_lead_inactive"] = len(inactive)
        m["components_lead_inactive_pct_of_led"] = _pct(len(inactive), len(with_lead))
        m["components_lead_inactive_pct_of_all"] = _pct(len(inactive), len(comps))
        hs = {}
        for c in inactive:
            hs[c["lead"]["h"]] = hs.get(c["lead"]["h"], 0) + 1
        m["components_lead_inactive_distinct_accounts"] = len(hs)
        m["components_lead_inactive_max_per_account"] = max(hs.values()) if hs else 0
        m["components_lead_inactive_projects"] = len({c["project"] for c in inactive})
        has_at = [c for c in comps if c.get("assigneeType") is not None]
        m["components_with_assigneeType_field"] = len(has_at)
        m["components_assignee_component_lead"] = sum(1 for c in has_at if c["assigneeType"] == "COMPONENT_LEAD")
        m["components_component_lead_and_lead_inactive"] = sum(
            1 for c in has_at if c["assigneeType"] == "COMPONENT_LEAD" and c.get("lead") and c["lead"]["active"] is False)
        has_valid = [c for c in comps if c.get("isAssigneeTypeValid") is not None]
        m["components_with_isAssigneeTypeValid_field"] = len(has_valid)
        m["components_isAssigneeTypeValid_false"] = sum(1 for c in has_valid if c["isAssigneeTypeValid"] is False)
        m["components_invalid_and_lead_inactive"] = sum(
            1 for c in has_valid if c["isAssigneeTypeValid"] is False and c.get("lead") and c["lead"]["active"] is False)
    if se:
        m["search_ts_utc"] = se.get("ts_start_utc")
        ua, us, ui = (se.get(k, {}) for k in ("unresolved_all", "unresolved_assigned", "unresolved_inactive"))
        m["unresolved"] = ua.get("total")
        m["unresolved_assigned"] = us.get("total")
        m["unresolved_assigned_inactive"] = ui.get("total")
        m["inactiveUsers_supported"] = ui.get("status") == 200 and ui.get("total") is not None
        if ui.get("errorMessages"):
            m["inactiveUsers_error"] = "; ".join(ui["errorMessages"])[:200]
        if ui.get("total") is not None:
            m["inactive_pct_of_unresolved"] = _pct(ui["total"], ua.get("total"))
            m["inactive_pct_of_assigned_unresolved"] = _pct(ui["total"], us.get("total"))
        th = se.get("age_thresholds") or {}
        for d, v in th.items():
            it, at = v["inactive"].get("total"), v["assigned"].get("total")
            m[f"inactive_not_updated_{d}d_pct"] = _pct(it, ui.get("total")) if it is not None else None
            m[f"assigned_not_updated_{d}d_pct"] = _pct(at, us.get("total")) if at is not None else None
        smp = se.get("age_sample") or {}
        if smp.get("values"):
            ref = dt.datetime.fromisoformat(smp["ts_utc"])
            ages = _age_days(smp["values"], ref)
            if ages:
                m["inactive_age_sample_n"] = len(ages)
                m["inactive_age_sample_method"] = smp.get("method")
                m["inactive_age_median_days"] = round(statistics.median(ages))
    cp = load(iid, "components_page") or {}
    if cp.get("components") is not None and cp.get("mode") == "paged":
        pc = cp["components"]
        m["component_page_census_ts_utc"] = cp.get("ts_utc")
        m["component_page_census_total"] = cp.get("page_total")
        m["component_page_census_fetched"] = len(pc)
        m["component_page_census_isAssigneeTypeValid_false"] = sum(1 for c in pc if c.get("isAssigneeTypeValid") is False)
    if pb.get("component_page"):
        m["component_page_status"] = pb["component_page"].get("status")
    m["robots_status"] = (pf.get("robots") or {}).get("status")
    m["robots_allows_rest"] = (pf.get("robots") or {}).get("allows_rest_search")
    return m


CSV_COLS = [
    "instance", "base", "deployment", "jira_version", "projects_ts_utc", "projects", "projects_lead_active_field",
    "projects_lead_inactive", "projects_lead_inactive_pct", "projects_lead_inactive_distinct_accounts",
    "inactive_lead_projects_detail_checked", "inactive_lead_projects_default_assignee_project_lead",
    "components_mode", "components_ts_utc", "components_projects_checked", "components", "components_with_lead",
    "components_lead_active_field", "components_lead_inactive", "components_lead_inactive_pct_of_led",
    "components_lead_inactive_pct_of_all", "components_lead_inactive_distinct_accounts",
    "components_lead_inactive_max_per_account", "components_lead_inactive_projects",
    "components_with_assigneeType_field", "components_assignee_component_lead",
    "components_component_lead_and_lead_inactive", "components_with_isAssigneeTypeValid_field",
    "components_isAssigneeTypeValid_false", "components_invalid_and_lead_inactive", "search_ts_utc", "unresolved",
    "unresolved_assigned", "unresolved_assigned_inactive", "inactiveUsers_supported", "inactiveUsers_error",
    "inactive_pct_of_unresolved", "inactive_pct_of_assigned_unresolved",
    "inactive_not_updated_90d_pct", "assigned_not_updated_90d_pct", "inactive_not_updated_365d_pct",
    "assigned_not_updated_365d_pct", "inactive_not_updated_730d_pct", "assigned_not_updated_730d_pct",
    "inactive_not_updated_1825d_pct", "assigned_not_updated_1825d_pct", "inactive_age_sample_n",
    "inactive_age_sample_method", "inactive_age_median_days", "component_page_status",
    "component_page_census_ts_utc", "component_page_census_total", "component_page_census_fetched",
    "component_page_census_isAssigneeTypeValid_false", "robots_status", "robots_allows_rest",
]


def summarize(ids):
    import csv
    rows = []
    for iid in ids:
        if not os.path.exists(os.path.join(RAW, iid, "preflight.json")):
            continue
        m = metrics(iid)
        save(iid, "metrics", m)
        rows.append(m)
    with open(os.path.join(RAW, "summary.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CSV_COLS, extrasaction="ignore")
        w.writeheader()
        for m in rows:
            w.writerow(m)
    return rows


# ----------------------------------------------------------------------------- CLI
def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    cmd, args = argv[1], argv[2:]
    flags = {a for a in args if a.startswith("--")}
    ids = [a for a in args if not a.startswith("--") and a in INSTANCES] or list(INSTANCES)
    opts = {}
    for i, a in enumerate(args):
        if a in ("--sample", "--cap") and i + 1 < len(args):
            opts[a] = int(args[i + 1])
    ensure_dir(RAW)
    if cmd == "summarize":
        rows = summarize(ids)
        print(json.dumps(rows, indent=1))
        return 0
    for iid in ids:
        try:
            if cmd == "preflight":
                rec = preflight(iid)
                if rec.get("serverInfo") and "--no-projects" not in flags:
                    pr = fetch_projects(iid)
                    rec["projects"] = pr["count"]
                print(json.dumps({k: rec.get(k) for k in ("instance", "base", "serverInfo_status", "serverInfo_location",
                                                          "serverInfo", "robots", "projects", "stopped")}, default=str))
            elif cmd == "projects":
                print(json.dumps({"instance": iid, "count": fetch_projects(iid)["count"]}))
            elif cmd == "probe":
                print(json.dumps(probe(iid)))
            elif cmd == "components":
                out = fetch_components(iid, paged="--paged" in flags, sample=opts.get("--sample"))
                print(json.dumps({"instance": iid, "components": out["count"], "projects_checked": len(out["projects_checked"]),
                                  "errors": out["errors"][:5]}))
            elif cmd == "leads":
                out = fetch_lead_details(iid, cap=opts.get("--cap", 60))
                print(json.dumps({"instance": iid, "targets": out["targets"], "checked": len(out["checked"])}))
            elif cmd == "search":
                out = run_search(iid, thresholds="--no-thresholds" not in flags)
                print(json.dumps({k: out.get(k) for k in ("instance", "unresolved_all", "unresolved_assigned",
                                                          "unresolved_inactive")}))
            else:
                print("unknown command", cmd)
                return 2
        except (HostBlocked, RobotsDisallowed, BudgetExhausted) as e:
            print(json.dumps({"instance": iid, "stopped": f"{type(e).__name__}: {e}"}))
        print(f"# requests used so far: {requests_used()}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
