from sqlalchemy import Float, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class RateEvent(Base):
    """One counted event (failed login, wrong OTP, OTP sent, OTP used). Kept in the database so limits
    survive restarts and are shared by every server instance."""
    __tablename__ = "rate_events"
    __table_args__ = (Index("ix_rate_events_bucket_key", "bucket", "key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    bucket: Mapped[str] = mapped_column(String(20), nullable=False)
    key: Mapped[str] = mapped_column(String(320), nullable=False)
    ts: Mapped[float] = mapped_column(Float, nullable=False)   # unix seconds
