from datetime import datetime

from pydantic import BaseModel


class VariantBase(BaseModel):
    sku: str
    name: str | None = None
    attributes: str | None = None
    price: float = 0
    current_stock: int = 0


class VariantCreate(VariantBase):
    pass


class VariantUpdate(BaseModel):
    sku: str | None = None
    name: str | None = None
    attributes: str | None = None
    price: float | None = None
    current_stock: int | None = None


class VariantResponse(VariantBase):
    id: int
    product_id: int
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class VariantList(BaseModel):
    total: int
    items: list[VariantResponse]
