from pydantic import BaseModel, field_validator

from app.schemas.supplier import SupplierResponse


class CategoryBase(BaseModel):
    name: str
    description: str | None = None


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True


class ProductBase(BaseModel):
    sku: str
    name: str
    description: str | None = None
    category_id: int | None = None
    supplier_id: int | None = None
    image_url: str | None = None
    price: float = 0
    min_stock: int = 10
    current_stock: int = 0

    @field_validator("price")
    @classmethod
    def price_non_negative(cls, v):
        if v < 0:
            raise ValueError("El precio no puede ser negativo")
        return v

    @field_validator("min_stock", "current_stock")
    @classmethod
    def stock_non_negative(cls, v):
        if v < 0:
            raise ValueError("El stock no puede ser negativo")
        return v


class ProductCreate(BaseModel):
    sku: str | None = None
    name: str
    description: str | None = None
    category_id: int | None = None
    supplier_id: int | None = None
    image_url: str | None = None
    price: float = 0
    min_stock: int = 10
    current_stock: int = 0

    @field_validator("price")
    @classmethod
    def price_non_negative(cls, v):
        if v < 0:
            raise ValueError("El precio no puede ser negativo")
        return v

    @field_validator("min_stock", "current_stock")
    @classmethod
    def stock_non_negative(cls, v):
        if v < 0:
            raise ValueError("El stock no puede ser negativo")
        return v


class ProductUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    category_id: int | None = None
    supplier_id: int | None = None
    image_url: str | None = None
    price: float | None = None
    min_stock: int | None = None

    @field_validator("price")
    @classmethod
    def price_non_negative(cls, v):
        if v is not None and v < 0:
            raise ValueError("El precio no puede ser negativo")
        return v

    @field_validator("min_stock")
    @classmethod
    def stock_non_negative(cls, v):
        if v is not None and v < 0:
            raise ValueError("El stock no puede ser negativo")
        return v


class ProductResponse(ProductBase):
    id: int
    category: CategoryResponse | None = None
    supplier: SupplierResponse | None = None

    class Config:
        from_attributes = True


class ProductList(BaseModel):
    total: int
    items: list[ProductResponse]
