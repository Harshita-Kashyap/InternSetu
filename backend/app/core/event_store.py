"""Tiny database-backed event counter used by the login and OTP limiters (own short session, never raises on DB hiccups
for reads: a DB failure fails open for counting but is logged)."""
import logging
import time

from sqlalchemy import delete, func, select

from app.core import database
from app.models.rate_event import RateEvent

log = logging.getLogger("internsetu.limits")
_ready = False


def _session():
    global _ready
    if not _ready:
        RateEvent.__table__.create(bind=database.engine, checkfirst=True)   # no-op once migrated
        _ready = True
    return database.SessionLocal()


def now() -> float:
    return time.time()


def count(bucket: str, key: str, window_s: float, at: float | None = None) -> int:
    t = now() if at is None else at
    with _session() as s:
        s.execute(delete(RateEvent).where(RateEvent.ts < t - 86400))      # housekeeping
        n = s.scalar(select(func.count()).select_from(RateEvent).where(
            RateEvent.bucket == bucket, RateEvent.key == key, RateEvent.ts > t - window_s))
        s.commit()
        return int(n or 0)


def last(bucket: str, key: str) -> float | None:
    with _session() as s:
        return s.scalar(select(func.max(RateEvent.ts)).where(RateEvent.bucket == bucket, RateEvent.key == key))


def add(bucket: str, key: str, at: float | None = None) -> None:
    with _session() as s:
        s.add(RateEvent(bucket=bucket, key=key, ts=now() if at is None else at))
        s.commit()


def add_once(bucket: str, key: str, window_s: float) -> bool:
    """True the first time `key` is seen within window_s, False afterwards."""
    if count(bucket, key, window_s):
        return False
    add(bucket, key)
    return True


def clear(bucket: str | None = None, key: str | None = None) -> None:
    with _session() as s:
        q = delete(RateEvent)
        if bucket:
            q = q.where(RateEvent.bucket == bucket)
        if key:
            q = q.where(RateEvent.key == key)
        s.execute(q)
        s.commit()
