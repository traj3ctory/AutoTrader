"""The password record on disk and the signed session tokens made from it."""
import hashlib
import hmac
import json
import os
import secrets
import time

from services import config

SCRYPT_COST = {"n": 2 ** 14, "r": 8, "p": 1}
RECORD_KEYS = ("salt", "hash", "secret", "hosts")


class AuthFileError(Exception):
    """The password file exists but cannot be used, so every request must be refused."""


def load_record():
    """None means no password has been set."""
    try:
        record = json.loads(config.AUTH_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None
    except (OSError, ValueError) as exc:
        raise AuthFileError("The password file cannot be read") from exc
    if not isinstance(record, dict) or not all(key in record for key in RECORD_KEYS):
        raise AuthFileError("The password file is incomplete")
    return record


def _save(record):
    config.AUTH_FILE.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    draft = config.AUTH_FILE.with_suffix(".tmp")
    draft.unlink(missing_ok=True)
    with os.fdopen(os.open(draft, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="utf-8") as handle:
        json.dump(record, handle)
    os.replace(draft, config.AUTH_FILE)


def _hash(password, salt):
    return hashlib.scrypt(password.encode("utf-8"), salt=bytes.fromhex(salt), **SCRYPT_COST).hex()


def set_password(password):
    """A new password also replaces the session secret, which signs every device out."""
    if len(password) < config.MIN_PASSWORD_LENGTH:
        raise ValueError(f"Use at least {config.MIN_PASSWORD_LENGTH} characters")
    previous = load_record() or {}
    salt = secrets.token_hex(16)
    _save({"salt": salt, "hash": _hash(password, salt), "secret": secrets.token_hex(32),
           "hosts": previous.get("hosts", [])})


def allow_host(host):
    record = load_record()
    if record is None:
        raise ValueError("Set a password before allowing another address")
    record["hosts"] = sorted({*record["hosts"], host.strip().lower().rstrip(".")})
    _save(record)


def password_matches(record, password):
    return hmac.compare_digest(_hash(password, record["salt"]), record["hash"])


def _sign(record, expires):
    return hmac.new(bytes.fromhex(record["secret"]), str(expires).encode("ascii"), hashlib.sha256).hexdigest()


def new_token(record):
    expires = int(time.time()) + config.SESSION_DAYS * 86_400
    return f"{expires}.{_sign(record, expires)}"


def token_valid(record, token):
    expires, _, signature = token.partition(".")
    if not (expires.isascii() and expires.isdigit() and len(expires) <= 12 and signature.isascii()):
        return False
    return hmac.compare_digest(signature, _sign(record, int(expires))) and int(expires) > time.time()
