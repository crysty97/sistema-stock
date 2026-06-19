from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.product import Product
from app.models.variant import ProductVariant
from app.routers.auth import get_current_active_user
from app.schemas.variant import VariantCreate, VariantList, VariantResponse, VariantUpdate

router = APIRouter(prefix="/products", tags=["variantes"])


@router.get("/{product_id}/variants", response_model=VariantList)
def list_variants(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    query = db.query(ProductVariant).filter(ProductVariant.product_id == product_id)
    total = query.count()
    items = query.all()
    return VariantList(total=total, items=items)


@router.post("/{product_id}/variants", response_model=VariantResponse)
def create_variant(
    product_id: int,
    variant: VariantCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    existing = db.query(ProductVariant).filter(ProductVariant.sku == variant.sku).first()
    if existing:
        raise HTTPException(status_code=400, detail="El SKU de la variante ya existe")
    db_variant = ProductVariant(product_id=product_id, **variant.model_dump())
    db.add(db_variant)
    db.commit()
    db.refresh(db_variant)
    return db_variant


@router.patch("/variants/{variant_id}", response_model=VariantResponse)
def update_variant(
    variant_id: int,
    variant_update: VariantUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    db_variant = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not db_variant:
        raise HTTPException(status_code=404, detail="Variante no encontrada")
    update_data = variant_update.model_dump(exclude_unset=True)
    if "sku" in update_data:
        existing = db.query(ProductVariant).filter(
            ProductVariant.sku == update_data["sku"],
            ProductVariant.id != variant_id,
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="El SKU de la variante ya existe")
    for key, value in update_data.items():
        setattr(db_variant, key, value)
    db.commit()
    db.refresh(db_variant)
    return db_variant


@router.delete("/variants/{variant_id}")
def delete_variant(
    variant_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    db_variant = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not db_variant:
        raise HTTPException(status_code=404, detail="Variante no encontrada")
    db.delete(db_variant)
    db.commit()
    return {"detail": "Variante eliminada"}
