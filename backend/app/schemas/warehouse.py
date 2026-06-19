from datetime import datetime

from pydantic import BaseModel


class WarehouseBase(BaseModel):
    name: str
    address: str | None = None


class WarehouseCreate(WarehouseBase):
    pass


class WarehouseUpdate(BaseModel):
    name: str | None = None
    address: str | None = None
    is_active: bool | None = None


class WarehouseResponse(WarehouseBase):
    id: int
    is_active: bool
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class WarehouseList(BaseModel):
    total: int
    items: list[WarehouseResponse]
