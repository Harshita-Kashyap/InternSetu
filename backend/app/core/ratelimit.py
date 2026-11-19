"""Failed-login limiter stored in the database (survives restarts, shared by all server instances)."""
from app.core import event_store
from app.core.config import settings
from app.core.errors import ApiError


class LoginLimiter:
    def check(self, key: str) -> None:
        if event_store.count("login_fail", key, settings.login_lockout_minutes * 60) >= settings.login_max_attempts:
            raise ApiError(
                429,
                "too_many_attempts",
                f"Too many failed attempts. Please try again in {settings.login_lockout_minutes} minutes.",
            )

    def fail(self, key: str) -> None:
        event_store.add("login_fail", key)

    def reset(self, key: str) -> None:
        event_store.clear("login_fail", key)

    def clear(self) -> None:
        event_store.clear("login_fail")


login_limiter = LoginLimiter()
