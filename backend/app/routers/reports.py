from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
import io
import csv

from app.database import get_db
from app.models.movement import Movement
from app.models.product import Product
from app.routers.auth import get_current_active_user
from app.schemas.movement import DashboardSummary, MovementList, MovementResponse
from app.services.stock import get_dashboard_summary, get_low_stock_products, get_stock_by_warehouse, get_warehouse_stock_summary

router = APIRouter(prefix="/reports", tags=["reportes"])


def _sanitize_csv_value(value: str) -> str:
    if value and isinstance(value, str) and len(value) > 0 and value[0] in ("=", "+", "-", "@", "\t", "\n"):
        return "'" + value
    return value


@router.get("/dashboard", response_model=DashboardSummary)
def dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return get_dashboard_summary(db)


@router.get("/inventory")
def inventory_report(
    search: str | None = None,
    category_id: int | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Product)
    if search:
        safe_search = search.replace("%", "\\%").replace("_", "\\_")
        query = query.filter(
            Product.name.ilike(f"%{safe_search}%", escape="\\") |
            Product.sku.ilike(f"%{safe_search}%", escape="\\")
        )
    if category_id:
        query = query.filter(Product.category_id == category_id)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.get("/movements", response_model=MovementList)
def movements_report(
    start_date: str | None = None,
    end_date: str | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Movement)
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
    total = query.count()
    items = query.order_by(Movement.date.desc()).offset(skip).limit(limit).all()
    return MovementList(total=total, items=items)


@router.get("/low-stock")
def low_stock_report(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return get_low_stock_products(db)


@router.get("/warehouse-stock")
def warehouse_stock_report(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return get_warehouse_stock_summary(db)


@router.get("/inventory/csv")
def inventory_csv(
    search: str | None = None,
    category_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Product)
    if search:
        safe_search = search.replace("%", "\\%").replace("_", "\\_")
        query = query.filter(
            Product.name.ilike(f"%{safe_search}%", escape="\\") |
            Product.sku.ilike(f"%{safe_search}%", escape="\\")
        )
    if category_id:
        query = query.filter(Product.category_id == category_id)
    items = query.all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "SKU", "Nombre", "Categoría", "Stock Actual", "Stock Mínimo", "Precio"])
    for item in items:
        writer.writerow([
            item.id,
            _sanitize_csv_value(item.sku or ""),
            _sanitize_csv_value(item.name or ""),
            _sanitize_csv_value(item.category.name if item.category else ""),
            item.current_stock,
            item.min_stock,
            float(item.price),
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=inventario.csv"},
    )


@router.get("/movements/csv")
def movements_csv(
    start_date: str | None = None,
    end_date: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    query = db.query(Movement)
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
    items = query.order_by(Movement.date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Producto", "Tipo", "Cantidad", "Fecha", "Notas"])
    for item in items:
        writer.writerow([
            item.id,
            _sanitize_csv_value(item.product.name if item.product else ""),
            item.type,
            item.quantity,
            item.date.isoformat() if item.date else "",
            _sanitize_csv_value(item.notes or ""),
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=movimientos.csv"},
    )
