from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.movement import Movement
from app.models.product import Product
from app.routers.auth import get_current_active_user
from app.schemas.movement import MovementCreate, MovementList, MovementResponse
from app.services.audit import log_action
from app.services.stock import update_stock
from app.services.email import check_and_send_low_stock_alerts

router = APIRouter(prefix="/movements", tags=["movimientos"])


@router.get("/", response_model=MovementList)
def list_movements(
    product_id: int | None = None,
    movement_type: str | None = None,
    warehouse_id: int | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Movement)
    if product_id:
        query = query.filter(Movement.product_id == product_id)
    if movement_type:
        query = query.filter(Movement.type == movement_type)
    if warehouse_id:
        query = query.filter(Movement.warehouse_id == warehouse_id)
    if start_date:
        try:
            start = datetime.fromisoformat(start_date)
            query = query.filter(Movement.date >= start)
        except ValueError:
            raise HTTPException(status_code=400, detail="Formato de start_date inválido")
    if end_date:
        try:
            end = datetime.fromisoformat(end_date)
            query = query.filter(Movement.date <= end)
        except ValueError:
            raise HTTPException(status_code=400, detail="Formato de end_date inválido")
    query = query.order_by(Movement.date.desc())
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return MovementList(total=total, items=items)


@router.post("/", response_model=MovementResponse)
def create_movement(
    movement: MovementCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    if movement.type == "transferencia":
        if not movement.warehouse_id or not getattr(movement, "target_warehouse_id", None):
            raise HTTPException(status_code=400, detail="Las transferencias requieren warehouse_id y target_warehouse_id")
        if movement.warehouse_id == getattr(movement, "target_warehouse_id", None):
            raise HTTPException(status_code=400, detail="Los almacenes de origen y destino deben ser diferentes")

    try:
        update_stock(
            db,
            movement.product_id,
            movement.type,
            movement.quantity,
            warehouse_id=movement.warehouse_id,
            target_warehouse_id=getattr(movement, "target_warehouse_id", None),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    db_movement = Movement(
        product_id=movement.product_id,
        user_id=current_user.id,
        warehouse_id=movement.warehouse_id,
        type=movement.type,
        quantity=movement.quantity,
        notes=movement.notes,
    )
    db.add(db_movement)
    db.commit()
    db.refresh(db_movement)

    log_action(db, current_user.id, current_user.username, "create", "movement", db_movement.id, f"Movimiento #{db_movement.id} creado ({movement.type})")
    db.commit()

    product = db.query(Product).filter(Product.id == movement.product_id).first()
    if product:
        check_and_send_low_stock_alerts(db, product)

    return db_movement
