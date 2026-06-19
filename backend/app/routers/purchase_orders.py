from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.product import Product
from app.models.purchase_order import PurchaseOrder, PurchaseOrderItem
from app.models.supplier import Supplier
from app.routers.auth import get_current_active_user
from pydantic import BaseModel
from app.schemas.purchase_order import (
    PurchaseOrderCreate,
    PurchaseOrderList,
    PurchaseOrderResponse,
    PurchaseOrderUpdate,
)
from app.services.audit import log_action
from app.services.stock import update_stock

router = APIRouter(prefix="/purchase-orders", tags=["órdenes de compra"])


def _po_to_response(po: PurchaseOrder) -> dict:
    items = []
    for item in po.items:
        items.append({
            "id": item.id,
            "product_id": item.product_id,
            "quantity": item.quantity,
            "received_quantity": item.received_quantity,
            "unit_price": float(item.unit_price),
            "product_name": item.product.name if item.product else None,
            "product_sku": item.product.sku if item.product else None,
        })
    return {
        "id": po.id,
        "supplier_id": po.supplier_id,
        "supplier_name": po.supplier.name if po.supplier else None,
        "user_id": po.user_id,
        "status": po.status,
        "total": float(po.total),
        "expected_date": po.expected_date.isoformat() if po.expected_date else None,
        "notes": po.notes,
        "created_at": po.created_at.isoformat() if po.created_at else None,
        "items": items,
    }


@router.get("/", response_model=PurchaseOrderList)
def list_purchase_orders(
    status: str | None = None,
    supplier_id: int | None = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(PurchaseOrder)
    if status:
        query = query.filter(PurchaseOrder.status == status)
    if supplier_id:
        query = query.filter(PurchaseOrder.supplier_id == supplier_id)
    total = query.count()
    items = query.order_by(PurchaseOrder.created_at.desc()).offset(skip).limit(limit).all()
    return PurchaseOrderList(total=total, items=[_po_to_response(po) for po in items])


@router.post("/", response_model=PurchaseOrderResponse)
def create_purchase_order(
    po_data: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    supplier = db.query(Supplier).filter(Supplier.id == po_data.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=400, detail="Proveedor no encontrado")

    if not po_data.items:
        raise HTTPException(status_code=400, detail="La orden debe tener al menos un item")

    total = 0
    items_data = []
    for item in po_data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Producto {item.product_id} no encontrado")
        item_total = item.quantity * item.unit_price
        total += item_total
        items_data.append(item)

    db_po = PurchaseOrder(
        supplier_id=po_data.supplier_id,
        user_id=current_user.id,
        status="pendiente",
        total=total,
        expected_date=datetime.fromisoformat(po_data.expected_date) if po_data.expected_date else None,
        notes=po_data.notes,
    )
    db.add(db_po)
    db.flush()

    for item_data in items_data:
        db_item = PurchaseOrderItem(
            purchase_order_id=db_po.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
        )
        db.add(db_item)

    db.commit()
    db.refresh(db_po)

    log_action(db, current_user.id, current_user.username, "create", "purchase_order", db_po.id, f"Orden de compra #{db_po.id} creada")
    db.commit()

    return _po_to_response(db_po)


@router.get("/{po_id}", response_model=PurchaseOrderResponse)
def get_purchase_order(
    po_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Orden de compra no encontrada")
    return _po_to_response(po)


@router.patch("/{po_id}", response_model=PurchaseOrderResponse)
def update_purchase_order(
    po_id: int,
    po_update: PurchaseOrderUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Orden de compra no encontrada")
    if po.status != "pendiente":
        raise HTTPException(status_code=400, detail="Solo se pueden editar órdenes pendientes")

    update_data = po_update.model_dump(exclude_unset=True)
    items_data = update_data.pop("items", None)

    if "supplier_id" in update_data:
        supplier = db.query(Supplier).filter(Supplier.id == update_data["supplier_id"]).first()
        if not supplier:
            raise HTTPException(status_code=400, detail="Proveedor no encontrado")

    if "expected_date" in update_data and update_data["expected_date"]:
        update_data["expected_date"] = datetime.fromisoformat(update_data["expected_date"])

    for key, value in update_data.items():
        setattr(po, key, value)

    if items_data is not None:
        for item in po.items:
            db.delete(item)
        total = 0
        for item_data in items_data:
            product = db.query(Product).filter(Product.id == item_data.product_id).first()
            if not product:
                raise HTTPException(status_code=400, detail=f"Producto {item_data.product_id} no encontrado")
            total += item_data.quantity * item_data.unit_price
            db_item = PurchaseOrderItem(
                purchase_order_id=po.id,
                product_id=item_data.product_id,
                quantity=item_data.quantity,
                unit_price=item_data.unit_price,
            )
            db.add(db_item)
        po.total = total

    db.commit()
    db.refresh(po)

    log_action(db, current_user.id, current_user.username, "update", "purchase_order", po.id, f"Orden de compra #{po.id} actualizada")
    db.commit()

    return _po_to_response(po)


class PartialReceiveRequest(BaseModel):
    item_ids: list[int]


@router.post("/{po_id}/receive")
def receive_purchase_order(
    po_id: int,
    body: PartialReceiveRequest | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Orden de compra no encontrada")
    if po.status not in ("pendiente", "parcial"):
        raise HTTPException(status_code=400, detail="Solo se pueden recibir órdenes pendientes o parciales")

    items_to_receive = po.items
    if body and body.item_ids:
        items_to_receive = [item for item in po.items if item.id in body.item_ids]
        if not items_to_receive:
            raise HTTPException(status_code=400, detail="No se encontraron los items especificados")

    received_items = []
    partially_received_items = []
    for item in items_to_receive:
        remaining = item.quantity - item.received_quantity
        if remaining <= 0:
            continue
        receive_qty = remaining
        update_stock(db, item.product_id, "entrada", receive_qty)
        item.received_quantity += receive_qty
        if item.received_quantity >= item.quantity:
            received_items.append(item.id)
        else:
            partially_received_items.append(item.id)

    all_fully_received = all(item.received_quantity >= item.quantity for item in po.items)
    any_received = any(item.received_quantity > 0 for item in po.items)

    if all_fully_received:
        po.status = "recibido"
    elif any_received:
        po.status = "parcial"

    log_action(db, current_user.id, current_user.username, "receive", "purchase_order", po.id, f"Orden de compra #{po.id} recibida")
    db.commit()
    return {"detail": "Orden recibida y stock actualizado", "status": po.status}


@router.post("/{po_id}/cancel")
def cancel_purchase_order(
    po_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Orden de compra no encontrada")
    if po.status != "pendiente":
        raise HTTPException(status_code=400, detail="Solo se pueden cancelar órdenes pendientes")

    po.status = "cancelado"

    log_action(db, current_user.id, current_user.username, "cancel", "purchase_order", po.id, f"Orden de compra #{po.id} cancelada")
    db.commit()
    return {"detail": "Orden cancelada"}
