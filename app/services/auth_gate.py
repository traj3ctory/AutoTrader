"""Decides which requests the app answers, and handles signing in and out."""
import datetime as dt
import sys
import threading
import time
from urllib.parse import urlsplit

from services import auth_store, config

LOCAL_HOSTS = {"127.0.0.1", "localhost"}
COOKIE_NAME = "autotrader_session"
# Reachable without a session, so the page can ask for the password.
OPEN_API_PATHS = {"/api/session", "/api/login", "/api/logout"}
FORWARD_HEADERS = ("X-Forwarded-For", "X-Forwarded-Host", "Forwarded")
_LOGIN_LOCK = threading.Lock()


def _split(url):
    try:
        return urlsplit(url)
    except ValueError:
        return urlsplit("")


def _host_name(headers):
    return (_split(f"//{headers.get('Host', '')}").hostname or "").rstrip(".")


def _from_other_site(headers):
    # The browser's own verdict wins; the Origin comparison covers clients that send none.
    fetch_site = headers.get("Sec-Fetch-Site")
    if fetch_site:
        return fetch_site not in ("same-origin", "none")
    origin = headers.get("Origin")
    return bool(origin) and _split(origin).netloc != headers.get("Host", "")


def _cookie_token(headers):
    for part in headers.get("Cookie", "").split(";"):
        name, _, value = part.strip().partition("=")
        if name == COOKIE_NAME:
            return value
    return ""


def signed_in(headers, record):
    return record is not None and auth_store.token_valid(record, _cookie_token(headers))


def refusal(*, method, path, headers):
    """(status, payload) when the request must not be answered, else None."""
    record = auth_store.load_record()
    host = _host_name(headers)
    # An unknown address is how another website reaches a local app, so it is refused first.
    if host not in LOCAL_HOSTS and host not in (record["hosts"] if record else []):
        return 403, {"error": "This address is not allowed"}
    is_api = path.startswith("/api/")
    if is_api and _from_other_site(headers):
        return 403, {"error": "Requests from other websites are refused"}
    if method == "POST" and not headers.get("Content-Type", "").startswith("application/json"):
        return 415, {"error": "Send JSON"}
    if record is None:
        # Without a password the app answers this computer only.
        forwarded = any(headers.get(name) for name in FORWARD_HEADERS)
        if host not in LOCAL_HOSTS or forwarded:
            return 403, {"error": "Set a password on the Mac before using the app from another device"}
        return None
    if is_api and path not in OPEN_API_PATHS and not signed_in(headers, record):
        return 401, {"error": "Sign in to continue"}
    return None


def session_status(headers):
    record = auth_store.load_record()
    return {"required": record is not None, "signedIn": signed_in(headers, record)}


def _cookie(headers, value, max_age):
    secure = "; Secure" if headers.get("X-Forwarded-Proto") == "https" else ""
    return f"{COOKIE_NAME}={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={max_age}{secure}"


def login(body, headers):
    """(status, payload, cookie). One attempt at a time, and a wrong one is slow."""
    record = auth_store.load_record()
    password = body.get("password") if isinstance(body, dict) else None
    if record is None or not isinstance(password, str) or not password:
        return 400, {"error": "Enter the password"}, None
    if not _LOGIN_LOCK.acquire(blocking=False):
        return 429, {"error": "Another sign in is being checked. Try again."}, None
    try:
        if not auth_store.password_matches(record, password):
            source = headers.get("X-Forwarded-For") or "this computer"
            when = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
            print(f"Failed sign in from {source!r} at {when} UTC", file=sys.stderr, flush=True)
            time.sleep(config.LOGIN_DELAY_SECONDS)
            return 401, {"error": "Wrong password"}, None
    finally:
        _LOGIN_LOCK.release()
    cookie = _cookie(headers, auth_store.new_token(record), config.SESSION_DAYS * 86_400)
    return 200, {"required": True, "signedIn": True}, cookie


def logout(headers):
    return 200, {"signedIn": False}, _cookie(headers, "", 0)
