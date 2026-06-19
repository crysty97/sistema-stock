from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.lot import Lot
from app.models.product import Product
from app.routers.auth import get_current_active_user

router = APIRouter(prefix="/products", tags=["lotes"])


class LotCreate(BaseModel):
    lot_number: str
    quantity: int = 0
    expiration_date: str | None = None


class LotUpdate(BaseModel):
    lot_number: str | None = None
    quantity: int | None = None
    expiration_date: str | None = None


class LotResponse(BaseModel):
    id: int
    product_id: int
    lot_number: str
    quantity: int
    expiration_date: datetime | None = None
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class LotList(BaseModel):
    total: int
    items: list[LotResponse]


@router.get("/{product_id}/lots", response_model=LotList)
def list_lots(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    query = db.query(Lot).filter(Lot.product_id == product_id)
    total = query.count()
    items = query.all()
    return LotList(total=total, items=items)


@router.post("/{product_id}/lots", response_model=LotResponse)
def create_lot(
    product_id: int,
    lot: LotCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    db_lot = Lot(
        product_id=product_id,
        lot_number=lot.lot_number,
        quantity=lot.quantity,
        expiration_date=datetime.fromisoformat(lot.expiration_date) if lot.expiration_date else None,
    )
    db.add(db_lot)
    db.commit()
    db.refresh(db_lot)
    return db_lot


@router.patch("/lots/{lot_id}", response_model=LotResponse)
def update_lot(
    lot_id: int,
    lot_update: LotUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    db_lot = db.query(Lot).filter(Lot.id == lot_id).first()
    if not db_lot:
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    update_data = lot_update.model_dump(exclude_unset=True)
    if "expiration_date" in update_data and update_data["expiration_date"]:
        update_data["expiration_date"] = datetime.fromisoformat(update_data["expiration_date"])
    for key, value in update_data.items():
        setattr(db_lot, key, value)
    db.commit()
    db.refresh(db_lot)
    return db_lot
