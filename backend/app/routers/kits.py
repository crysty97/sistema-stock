from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.kit import Kit
from app.models.movement import Movement
from app.models.product import Product
from app.routers.auth import get_current_active_user
from app.services.audit import log_action
from app.services.stock import update_stock

router = APIRouter(prefix="/products", tags=["kits"])


class KitCreateRequest(BaseModel):
    component_id: int
    quantity: int = 1


def _kit_to_response(kit: Kit) -> dict:
    return {
        "id": kit.id,
        "product_id": kit.product_id,
        "component_id": kit.component_id,
        "component_name": kit.component.name if kit.component else None,
        "component_sku": kit.component.sku if kit.component else None,
        "quantity": kit.quantity,
        "component_stock": kit.component.current_stock if kit.component else 0,
    }


@router.get("/{product_id}/kits")
def list_kits(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    kits = db.query(Kit).filter(Kit.product_id == product_id).all()
    return [_kit_to_response(k) for k in kits]


@router.post("/{product_id}/kits")
def add_component(
    product_id: int,
    data: KitCreateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    component = db.query(Product).filter(Product.id == data.component_id).first()
    if not component:
        raise HTTPException(status_code=400, detail="Componente no encontrado")
    if data.component_id == product_id:
        raise HTTPException(status_code=400, detail="Un producto no puede ser componente de sí mismo")
    existing = db.query(Kit).filter(
        Kit.product_id == product_id,
        Kit.component_id == data.component_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Este componente ya está registrado en el kit")
    kit = Kit(product_id=product_id, component_id=data.component_id, quantity=data.quantity)
    db.add(kit)
    db.commit()
    db.refresh(kit)
    return _kit_to_response(kit)


@router.delete("/kits/{kit_id}")
def remove_component(
    kit_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    kit = db.query(Kit).filter(Kit.id == kit_id).first()
    if not kit:
        raise HTTPException(status_code=404, detail="Componente no encontrado")
    db.delete(kit)
    db.commit()
    return {"detail": "Componente eliminado del kit"}


@router.post("/{product_id}/kits/assemble")
def assemble_kit(
    product_id: int,
    quantity: int = 1,
    warehouse_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    kits = db.query(Kit).filter(Kit.product_id == product_id).all()
    if not kits:
        raise HTTPException(status_code=400, detail="El producto no tiene componentes definidos")
    for kit in kits:
        component = db.query(Product).filter(Product.id == kit.component_id).first()
        needed = kit.quantity * quantity
        if component.current_stock < needed:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente del componente '{component.name}'. "
                       f"Disponible: {component.current_stock}, Necesario: {needed}",
            )
    for kit in kits:
        needed = kit.quantity * quantity
        update_stock(db, kit.component_id, "salida", needed, warehouse_id=warehouse_id)
        component = db.query(Product).filter(Product.id == kit.component_id).first()
        movement = Movement(
            product_id=kit.component_id,
            user_id=current_user.id,
            warehouse_id=warehouse_id,
            type="salida",
            quantity=needed,
            notes=f"Ensamble de kit: {product.name}",
        )
        db.add(movement)

    update_stock(db, product_id, "entrada", quantity, warehouse_id=warehouse_id)
    kit_movement = Movement(
        product_id=product_id,
        user_id=current_user.id,
        warehouse_id=warehouse_id,
        type="entrada",
        quantity=quantity,
        notes=f"Kit ensamblado: {quantity} unidad(es)",
    )
    db.add(kit_movement)

    log_action(db, current_user.id, current_user.username, "assemble", "kit", product_id, f"Kit '{product.name}' ensamblado x{quantity}")
    db.commit()

    return {"detail": f"Kit ensamblado. +{quantity} unidad(es) de '{product.name}'"}
