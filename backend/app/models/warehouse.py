from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Text, Boolean
from sqlalchemy.orm import relationship

from app.database import Base


class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    address = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    stock_locations = relationship("ProductStock", back_populates="warehouse", cascade="all, delete-orphan")
    movements = relationship("Movement", back_populates="warehouse")
