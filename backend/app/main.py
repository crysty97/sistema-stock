import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.middleware.rate_limit import RateLimitMiddleware

from app.database import engine
from app.models import Base
from app.routers import (
    auth_router,
    products_router,
    movements_router,
    reports_router,
    alerts_router,
)
from app.routers.settings import router as settings_router
from app.routers.suppliers import router as suppliers_router
from app.routers.warehouses import router as warehouses_router
from app.routers.purchase_orders import router as purchase_orders_router
from app.routers.reports_pdf import router as reports_pdf_router
from app.routers.audit import router as audit_router
from app.routers.variants import router as variants_router
from app.routers.kits import router as kits_router
from app.routers.lots import router as lots_router
from app.routers.sale_orders import router as sale_orders_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Stock Control API",
    description="API para control de inventario de almacén",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware, max_requests=10, window_seconds=60)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(movements_router)
app.include_router(reports_router)
app.include_router(alerts_router)
app.include_router(settings_router)
app.include_router(suppliers_router)
app.include_router(warehouses_router)
app.include_router(purchase_orders_router)
app.include_router(reports_pdf_router)
app.include_router(audit_router)
app.include_router(variants_router)
app.include_router(kits_router)
app.include_router(lots_router)
app.include_router(sale_orders_router)


@app.get("/")
def root():
    return {"message": "Stock Control API - Funcionando correctamente"}
