from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings

if settings.database_url.startswith("sqlite"):
    _connect_args = {"check_same_thread": False}
else:   # PostgreSQL: send keep-alive packets so a phone hotspot or router does not drop a quiet connection
    _connect_args = {"connect_timeout": 15, "keepalives": 1, "keepalives_idle": 20, "keepalives_interval": 10, "keepalives_count": 5}

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
