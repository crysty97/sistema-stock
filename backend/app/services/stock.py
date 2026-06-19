from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.movement import Movement
from app.models.product_stock import ProductStock
from app.services.settings import get_setting_or_default


def update_stock(
    db: Session,
    product_id: int,
    movement_type: str,
    quantity: int,
    warehouse_id: int | None = None,
    target_warehouse_id: int | None = None,
) -> Product:
    product = db.query(Product).filter(Product.id == product_id)
    if db.bind.dialect.name != "sqlite":
        product = product.with_for_update()
    product = product.first()
    if not product:
        raise ValueError("Producto no encontrado")

    if movement_type == "entrada":
        product.current_stock += quantity
    elif movement_type == "salida":
        if product.current_stock < quantity:
            raise ValueError(f"Stock insuficiente. Disponible: {product.current_stock}")
        product.current_stock -= quantity
    elif movement_type == "transferencia":
        if not warehouse_id or not target_warehouse_id:
            raise ValueError("Para transferencia se requiere warehouse_id y target_warehouse_id")
        source_stock = db.query(ProductStock).filter(
            ProductStock.product_id == product_id,
            ProductStock.warehouse_id == warehouse_id,
        ).first()
        if not source_stock or source_stock.quantity < quantity:
            available = source_stock.quantity if source_stock else 0
            raise ValueError(f"Stock insuficiente en almacén origen. Disponible: {available}")
        source_stock.quantity -= quantity
        target_stock = db.query(ProductStock).filter(
            ProductStock.product_id == product_id,
            ProductStock.warehouse_id == target_warehouse_id,
        ).first()
        if not target_stock:
            target_stock = ProductStock(
                product_id=product_id,
                warehouse_id=target_warehouse_id,
                quantity=0,
            )
            db.add(target_stock)
        target_stock.quantity += quantity
    else:
        raise ValueError("Tipo de movimiento inválido")

    if movement_type != "transferencia" and warehouse_id:
        stock_record = db.query(ProductStock).filter(
            ProductStock.product_id == product_id,
            ProductStock.warehouse_id == warehouse_id,
        ).first()
        if not stock_record:
            stock_record = ProductStock(
                product_id=product_id,
                warehouse_id=warehouse_id,
                quantity=0,
            )
            db.add(stock_record)
        if movement_type == "entrada":
            stock_record.quantity += quantity
        elif movement_type == "salida":
            if stock_record.quantity < quantity:
                raise ValueError(f"Stock insuficiente en almacén. Disponible: {stock_record.quantity}")
            stock_record.quantity -= quantity

    return product


def get_stock_by_warehouse(db: Session, product_id: int) -> list[dict]:
    records = (
        db.query(ProductStock)
        .filter(ProductStock.product_id == product_id)
        .all()
    )
    return [
        {
            "warehouse_id": r.warehouse_id,
            "warehouse_name": r.warehouse.name if r.warehouse else None,
            "quantity": r.quantity,
        }
        for r in records
    ]


def get_warehouse_stock_summary(db: Session) -> list[dict]:
    results = (
        db.query(
            ProductStock.warehouse_id,
            func.coalesce(func.sum(ProductStock.quantity), 0).label("total_stock"),
            func.count(ProductStock.product_id).label("product_count"),
        )
        .group_by(ProductStock.warehouse_id)
        .all()
    )
    from app.models.warehouse import Warehouse

    warehouse_map = {w.id: w.name for w in db.query(Warehouse).all()}
    return [
        {
            "warehouse_id": row.warehouse_id,
            "warehouse_name": warehouse_map.get(row.warehouse_id),
            "total_stock": int(row.total_stock),
            "product_count": row.product_count,
        }
        for row in results
    ]


def get_low_stock_products(db: Session) -> list[Product]:
    return db.query(Product).filter(Product.current_stock <= Product.min_stock).all()


def get_low_stock_products_by_global_threshold(db: Session) -> list[Product]:
    threshold = int(get_setting_or_default(db, "low_stock_threshold"))
    return db.query(Product).filter(Product.current_stock <= threshold).all()


def get_dashboard_summary(db: Session) -> dict:
    total_products = db.query(Product).count()
    total_stock = db.query(func.coalesce(func.sum(Product.current_stock), 0)).scalar()
    total_movements = db.query(Movement).count()
    low_stock_count = db.query(Product).filter(Product.current_stock <= Product.min_stock).count()
    inventory_value = db.query(
        func.coalesce(func.sum(Product.price * Product.current_stock), 0)
    ).scalar()
    return {
        "total_products": total_products,
        "total_stock": total_stock,
        "total_movements": total_movements,
        "low_stock_count": low_stock_count,
        "inventory_value": float(inventory_value),
    }
