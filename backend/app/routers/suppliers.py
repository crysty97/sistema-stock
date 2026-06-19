from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.supplier import Supplier
from app.routers.auth import get_current_active_user
from app.schemas.supplier import (
    SupplierCreate,
    SupplierList,
    SupplierResponse,
    SupplierUpdate,
)
from app.services.audit import log_action

router = APIRouter(prefix="/suppliers", tags=["proveedores"])


@router.get("/", response_model=SupplierList)
def list_suppliers(
    search: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Supplier)
    if search:
        safe_search = search.replace("%", "\\%").replace("_", "\\_")
        query = query.filter(
            Supplier.name.ilike(f"%{safe_search}%", escape="\\")
        )
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return SupplierList(total=total, items=items)


@router.post("/", response_model=SupplierResponse)
def create_supplier(
    supplier: SupplierCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    db_supplier = Supplier(**supplier.model_dump())
    db.add(db_supplier)
    db.commit()
    db.refresh(db_supplier)

    log_action(db, current_user.id, current_user.username, "create", "supplier", db_supplier.id, f"Proveedor '{db_supplier.name}' creado")
    db.commit()

    return db_supplier


@router.get("/{supplier_id}", response_model=SupplierResponse)
def get_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return supplier


@router.patch("/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: int,
    supplier_update: SupplierUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    update_data = supplier_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(supplier, key, value)
    db.commit()
    db.refresh(supplier)

    log_action(db, current_user.id, current_user.username, "update", "supplier", supplier.id, f"Proveedor '{supplier.name}' actualizado")
    db.commit()

    return supplier


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    if supplier.products:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar: el proveedor tiene productos asociados"
        )

    log_action(db, current_user.id, current_user.username, "delete", "supplier", supplier.id, f"Proveedor '{supplier.name}' eliminado")
    db.delete(supplier)
    db.commit()
    return {"detail": "Proveedor eliminado"}
