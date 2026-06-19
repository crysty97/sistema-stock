from datetime import datetime

from pydantic import BaseModel, field_validator


class SaleOrderItemBase(BaseModel):
    product_id: int
    quantity: int
    unit_price: float

    @field_validator("quantity")
    @classmethod
    def quantity_positive(cls, v):
        if v <= 0:
            raise ValueError("La cantidad debe ser mayor a 0")
        return v


class SaleOrderItemCreate(SaleOrderItemBase):
    pass


class SaleOrderItemResponse(SaleOrderItemBase):
    id: int
    product_name: str | None = None
    product_sku: str | None = None

    class Config:
        from_attributes = True


class SaleOrderBase(BaseModel):
    customer_name: str
    customer_email: str | None = None
    customer_phone: str | None = None
    notes: str | None = None


class SaleOrderCreate(SaleOrderBase):
    items: list[SaleOrderItemCreate]


class SaleOrderUpdate(BaseModel):
    customer_name: str | None = None
    customer_email: str | None = None
    customer_phone: str | None = None
    notes: str | None = None
    status: str | None = None
    items: list[SaleOrderItemCreate] | None = None


class SaleOrderResponse(BaseModel):
    id: int
    customer_name: str
    customer_email: str | None = None
    customer_phone: str | None = None
    user_id: int
    status: str
    total: float
    notes: str | None = None
    created_at: str | None = None
    updated_at: str | None = None
    items: list[SaleOrderItemResponse] = []

    class Config:
        from_attributes = True


class SaleOrderList(BaseModel):
    total: int
    items: list[SaleOrderResponse]
