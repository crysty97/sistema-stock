from datetime import datetime

from pydantic import BaseModel, field_validator

from app.schemas.product import ProductResponse
from app.schemas.user import UserResponse


class MovementBase(BaseModel):
    product_id: int
    type: str
    quantity: int
    warehouse_id: int | None = None
    target_warehouse_id: int | None = None
    notes: str | None = None

    @field_validator("type")
    @classmethod
    def validate_type(cls, v):
        if v not in ("entrada", "salida", "transferencia"):
            raise ValueError("El tipo debe ser 'entrada', 'salida' o 'transferencia'")
        return v

    @field_validator("quantity")
    @classmethod
    def quantity_positive(cls, v):
        if v <= 0:
            raise ValueError("La cantidad debe ser mayor a 0")
        return v


class MovementCreate(MovementBase):
    pass


class MovementResponse(MovementBase):
    id: int
    user_id: int
    date: datetime
    product: ProductResponse | None = None
    user: UserResponse | None = None

    class Config:
        from_attributes = True


class MovementList(BaseModel):
    total: int
    items: list[MovementResponse]


class LowStockProduct(BaseModel):
    id: int
    sku: str
    name: str
    current_stock: int
    min_stock: int

    class Config:
        from_attributes = True


class DashboardSummary(BaseModel):
    total_products: int
    total_stock: int
    total_movements: int
    low_stock_count: int
    inventory_value: float
