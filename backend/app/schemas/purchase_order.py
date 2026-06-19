from pydantic import BaseModel, field_validator


class PurchaseOrderItemBase(BaseModel):
    product_id: int
    quantity: int
    unit_price: float = 0

    @field_validator("quantity")
    @classmethod
    def quantity_positive(cls, v):
        if v <= 0:
            raise ValueError("La cantidad debe ser mayor a 0")
        return v


class PurchaseOrderItemCreate(PurchaseOrderItemBase):
    pass


class PurchaseOrderItemResponse(PurchaseOrderItemBase):
    id: int
    product_name: str | None = None
    product_sku: str | None = None

    class Config:
        from_attributes = True


class PurchaseOrderBase(BaseModel):
    supplier_id: int
    expected_date: str | None = None
    notes: str | None = None


class PurchaseOrderCreate(PurchaseOrderBase):
    items: list[PurchaseOrderItemCreate]


class PurchaseOrderUpdate(BaseModel):
    supplier_id: int | None = None
    expected_date: str | None = None
    notes: str | None = None
    status: str | None = None
    items: list[PurchaseOrderItemCreate] | None = None


class PurchaseOrderResponse(BaseModel):
    id: int
    supplier_id: int
    supplier_name: str | None = None
    user_id: int
    status: str
    total: float
    expected_date: str | None = None
    notes: str | None = None
    created_at: str | None = None
    items: list[PurchaseOrderItemResponse] = []

    class Config:
        from_attributes = True


class PurchaseOrderList(BaseModel):
    total: int
    items: list[PurchaseOrderResponse]
