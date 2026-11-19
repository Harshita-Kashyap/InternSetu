"""One-time codes (OTP) without a database table.

How it works (plain words):
* The code is 6 digits computed from a secret key + the user + "what the code is for" + a 5-minute time slot.
* It is also tied to the user's current password hash, so it stops working the moment the password changes (single use).
* A code is accepted in the current and the previous time slot, so it lives 5-10 minutes.
* Wrong guesses are counted per account (OtpLimiter); resending is rate-limited.
Pure Python, no framework imports, so it can be tested on its own. Limits are stored in the database (rate_events), so they survive restarts and work with many servers.
"""
import hashlib
import hmac
import time

from app.core import event_store

SLOT_SECONDS = 300          # one time slot = 5 minutes
CODE_DIGITS = 6


def _slot(now: float | None) -> int:
    return int((time.time() if now is None else now) // SLOT_SECONDS)


def _code_for(secret: str, user_id: int, binding: str, purpose: str, slot: int) -> str:
    msg = f"{purpose}|{user_id}|{binding}|{slot}".encode()
    digest = hmac.new(secret.encode(), msg, hashlib.sha256).digest()
    return str(int.from_bytes(digest[:8], "big") % 10 ** CODE_DIGITS).zfill(CODE_DIGITS)


def make_code(secret: str, user_id: int, binding: str, purpose: str, now: float | None = None) -> str:
    """binding = something that changes after use, e.g. the user's password hash."""
    return _code_for(secret, user_id, binding, purpose, _slot(now))


def verify_code(secret: str, user_id: int, binding: str, purpose: str, code: str, now: float | None = None) -> bool:
    code = (code or "").strip()
    if len(code) != CODE_DIGITS or not code.isdigit():
        return False
    slot = _slot(now)
    ok = False
    for s in (slot, slot - 1):                      # no early exit: same work whatever the result
        ok |= hmac.compare_digest(_code_for(secret, user_id, binding, purpose, s), code)
    return ok


class OtpLimiter:
    """Max wrong guesses per key in a window, plus a minimum gap between sends. Stored in the database."""

    def __init__(self, max_wrong: int = 5, window_s: int = 900, resend_gap_s: int = 60) -> None:
        self.max_wrong, self.window_s, self.resend_gap_s = max_wrong, window_s, resend_gap_s

    def locked(self, key: str, now: float | None = None) -> bool:
        return event_store.count("otp_wrong", key, self.window_s, now) >= self.max_wrong

    def wrong(self, key: str, now: float | None = None) -> None:
        event_store.add("otp_wrong", key, now)

    def can_send(self, key: str, now: float | None = None) -> bool:
        last = event_store.last("otp_sent", key)
        t = time.time() if now is None else now
        return last is None or t - last >= self.resend_gap_s

    def sent(self, key: str, now: float | None = None) -> None:
        event_store.add("otp_sent", key, now)

    def clear(self, key: str | None = None) -> None:
        event_store.clear("otp_wrong", key); event_store.clear("otp_sent", key)


class UsedCodes:
    """Remembers accepted codes so a login/delete code works only once (stored in the database)."""

    def use(self, user_id: int, purpose: str, code: str, now: float | None = None) -> bool:
        """True the first time this code is presented, False afterwards."""
        return event_store.add_once("code_used", f"{purpose}|{user_id}|{code.strip()}", 3 * SLOT_SECONDS)

    def clear(self) -> None:
        event_store.clear("code_used")


otp_limiter = OtpLimiter()
used_codes = UsedCodes()
