from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.warehouse import Warehouse
from app.routers.auth import get_current_active_user
from app.schemas.warehouse import (
    WarehouseCreate,
    WarehouseList,
    WarehouseResponse,
    WarehouseUpdate,
)
from app.services.audit import log_action

router = APIRouter(prefix="/warehouses", tags=["almacenes"])


@router.get("/", response_model=WarehouseList)
def list_warehouses(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    total = db.query(Warehouse).count()
    items = db.query(Warehouse).offset(skip).limit(limit).all()
    return WarehouseList(total=total, items=items)


@router.post("/", response_model=WarehouseResponse)
def create_warehouse(
    warehouse: WarehouseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    existing = db.query(Warehouse).filter(Warehouse.name == warehouse.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Ya existe un almacén con ese nombre")
    db_warehouse = Warehouse(**warehouse.model_dump())
    db.add(db_warehouse)
    db.commit()
    db.refresh(db_warehouse)

    log_action(db, current_user.id, current_user.username, "create", "warehouse", db_warehouse.id, f"Almacén '{db_warehouse.name}' creado")
    db.commit()

    return db_warehouse


@router.get("/{warehouse_id}", response_model=WarehouseResponse)
def get_warehouse(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Almacén no encontrado")
    return warehouse


@router.patch("/{warehouse_id}", response_model=WarehouseResponse)
def update_warehouse(
    warehouse_id: int,
    warehouse_update: WarehouseUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Almacén no encontrado")
    update_data = warehouse_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(warehouse, key, value)
    db.commit()
    db.refresh(warehouse)

    log_action(db, current_user.id, current_user.username, "update", "warehouse", warehouse.id, f"Almacén '{warehouse.name}' actualizado")
    db.commit()

    return warehouse


@router.delete("/{warehouse_id}")
def delete_warehouse(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Almacén no encontrado")
    if warehouse.stock_locations:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar: el almacén tiene stock registrado"
        )

    log_action(db, current_user.id, current_user.username, "delete", "warehouse", warehouse.id, f"Almacén '{warehouse.name}' eliminado")
    db.delete(warehouse)
    db.commit()
    return {"detail": "Almacén eliminado"}
