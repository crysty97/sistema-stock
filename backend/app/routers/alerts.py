from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers.auth import get_current_active_user
from app.schemas.product import ProductResponse
from app.services.stock import get_low_stock_products_by_global_threshold

router = APIRouter(prefix="/alerts", tags=["alertas"])


@router.get("/low-stock", response_model=list[ProductResponse])
def get_alerts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return get_low_stock_products_by_global_threshold(db)
