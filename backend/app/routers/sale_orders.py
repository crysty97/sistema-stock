from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.product import Product
from app.models.sale_order import SaleOrder, SaleOrderItem
from app.routers.auth import get_current_active_user
from app.schemas.sale_order import (
    SaleOrderCreate,
    SaleOrderList,
    SaleOrderResponse,
    SaleOrderUpdate,
)
from app.services.audit import log_action
from app.services.stock import update_stock

router = APIRouter(prefix="/sale-orders", tags=["órdenes de venta"])


def _so_to_response(so: SaleOrder) -> dict:
    items = []
    for item in so.items:
        items.append({
            "id": item.id,
            "product_id": item.product_id,
            "quantity": item.quantity,
            "unit_price": float(item.unit_price),
            "product_name": item.product.name if item.product else None,
            "product_sku": item.product.sku if item.product else None,
        })
    return {
        "id": so.id,
        "customer_name": so.customer_name,
        "customer_email": so.customer_email,
        "customer_phone": so.customer_phone,
        "user_id": so.user_id,
        "status": so.status,
        "total": float(so.total),
        "notes": so.notes,
        "created_at": so.created_at.isoformat() if so.created_at else None,
        "updated_at": so.updated_at.isoformat() if so.updated_at else None,
        "items": items,
    }


@router.get("/", response_model=SaleOrderList)
def list_sale_orders(
    status: str | None = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(SaleOrder)
    if status:
        query = query.filter(SaleOrder.status == status)
    total = query.count()
    items = query.order_by(SaleOrder.created_at.desc()).offset(skip).limit(limit).all()
    return SaleOrderList(total=total, items=[_so_to_response(so) for so in items])


@router.post("/", response_model=SaleOrderResponse)
def create_sale_order(
    so_data: SaleOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    if not so_data.items:
        raise HTTPException(status_code=400, detail="La orden debe tener al menos un item")

    total = 0
    for item in so_data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Producto {item.product_id} no encontrado")
        total += item.quantity * item.unit_price

    db_so = SaleOrder(
        customer_name=so_data.customer_name,
        customer_email=so_data.customer_email,
        customer_phone=so_data.customer_phone,
        user_id=current_user.id,
        status="pendiente",
        total=total,
        notes=so_data.notes,
    )
    db.add(db_so)
    db.flush()

    for item_data in so_data.items:
        db_item = SaleOrderItem(
            sale_order_id=db_so.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
        )
        db.add(db_item)

    db.commit()
    db.refresh(db_so)

    log_action(db, current_user.id, current_user.username, "create", "sale_order", db_so.id, f"Orden de venta #{db_so.id} creada")
    db.commit()

    return _so_to_response(db_so)


@router.get("/{so_id}", response_model=SaleOrderResponse)
def get_sale_order(
    so_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    so = db.query(SaleOrder).filter(SaleOrder.id == so_id).first()
    if not so:
        raise HTTPException(status_code=404, detail="Orden de venta no encontrada")
    return _so_to_response(so)


@router.post("/{so_id}/complete")
def complete_sale_order(
    so_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    so = db.query(SaleOrder).filter(SaleOrder.id == so_id).first()
    if not so:
        raise HTTPException(status_code=404, detail="Orden de venta no encontrada")
    if so.status != "pendiente":
        raise HTTPException(status_code=400, detail="Solo se pueden completar órdenes pendientes")

    for item in so.items:
        query = db.query(Product).filter(Product.id == item.product_id)
        if db.bind.dialect.name != "sqlite":
            query = query.with_for_update()
        product = query.first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Producto {item.product_id} no encontrado")
        if product.current_stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para '{product.name}'. "
                       f"Disponible: {product.current_stock}, Necesario: {item.quantity}",
            )
        product.current_stock -= item.quantity

    for item in so.items:
        update_stock(db, item.product_id, "salida", item.quantity)

    so.status = "completada"

    log_action(db, current_user.id, current_user.username, "complete", "sale_order", so.id, f"Orden de venta #{so.id} completada")
    db.commit()
    return {"detail": "Orden completada y stock descontado"}


@router.post("/{so_id}/cancel")
def cancel_sale_order(
    so_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    so = db.query(SaleOrder).filter(SaleOrder.id == so_id).first()
    if not so:
        raise HTTPException(status_code=404, detail="Orden de venta no encontrada")
    if so.status != "pendiente":
        raise HTTPException(status_code=400, detail="Solo se pueden cancelar órdenes pendientes")
    so.status = "cancelada"

    log_action(db, current_user.id, current_user.username, "cancel", "sale_order", so.id, f"Orden de venta #{so.id} cancelada")
    db.commit()
    return {"detail": "Orden cancelada"}
