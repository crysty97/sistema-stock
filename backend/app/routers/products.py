import csv
import io
import json
import os
import uuid

import qrcode
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.models.supplier import Supplier
from app.routers.auth import get_current_active_user
from app.schemas.product import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
    ProductCreate,
    ProductList,
    ProductResponse,
    ProductUpdate,
)
from app.services.audit import log_action
from app.services.settings import get_setting_or_default

router = APIRouter(prefix="/products", tags=["productos"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

MAX_IMAGE_SIZE = 5 * 1024 * 1024


@router.get("/", response_model=ProductList)
def list_products(
    search: str | None = None,
    category_id: int | None = None,
    supplier_id: int | None = None,
    skip: int = 0,
    limit: int = 50,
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
    if supplier_id:
        query = query.filter(Product.supplier_id == supplier_id)
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return ProductList(total=total, items=items)


@router.post("/", response_model=ProductResponse)
def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    sku = product.sku
    auto_generate = get_setting_or_default(db, "auto_generate_sku") == "true"
    if not sku and auto_generate:
        sku_prefix = get_setting_or_default(db, "sku_prefix") or "PROD"
        last = db.query(Product).order_by(Product.id.desc()).first()
        next_num = (last.id + 1) if last else 1
        sku = f"{sku_prefix}-{next_num:04d}"
        while db.query(Product).filter(Product.sku == sku).first():
            next_num += 1
            sku = f"{sku_prefix}-{next_num:04d}"

    existing = db.query(Product).filter(Product.sku == sku).first()
    if existing:
        raise HTTPException(status_code=400, detail="El SKU ya existe")

    data = product.model_dump()
    data["sku"] = sku
    if "min_stock" not in data or data["min_stock"] is None:
        data["min_stock"] = int(get_setting_or_default(db, "default_min_stock"))
    db_product = Product(**data)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)

    log_action(db, current_user.id, current_user.username, "create", "product", db_product.id, f"Producto '{db_product.name}' creado")
    db.commit()

    return db_product


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product


@router.get("/{product_id}/qr")
def get_product_qr(
    product_id: int,
    size: int = 300,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    if size > 1000:
        size = 1000

    qr_data = json.dumps({
        "sku": product.sku,
        "name": product.name,
        "price": float(product.price),
        "stock": product.current_stock,
    }, ensure_ascii=False)

    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(qr_data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    img = img.resize((size, size))

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return StreamingResponse(buf, media_type="image/png")


@router.post("/{product_id}/image")
def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Tipo de archivo no permitido. Use JPG, PNG, WebP o GIF")

    content = file.file.read()
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="El archivo excede el tamaño máximo de 5MB")

    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"product_{product_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as f:
        f.write(content)

    if product.image_url and os.path.exists(os.path.join(UPLOAD_DIR, os.path.basename(product.image_url))):
        os.remove(os.path.join(UPLOAD_DIR, os.path.basename(product.image_url)))

    product.image_url = f"/uploads/{filename}"
    db.commit()
    db.refresh(product)
    return {"image_url": product.image_url}


@router.delete("/{product_id}/image")
def delete_product_image(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    if product.image_url:
        filepath = os.path.join(UPLOAD_DIR, os.path.basename(product.image_url))
        if os.path.exists(filepath):
            os.remove(filepath)
        product.image_url = None
        db.commit()
    return {"detail": "Imagen eliminada"}


@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    product_update: ProductUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    update_data = product_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)

    log_action(db, current_user.id, current_user.username, "update", "product", product.id, f"Producto '{product.name}' actualizado")
    db.commit()

    return product


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    if product.movements:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar: el producto tiene movimientos registrados"
        )
    if product.image_url:
        filepath = os.path.join(UPLOAD_DIR, os.path.basename(product.image_url))
        if os.path.exists(filepath):
            os.remove(filepath)

    log_action(db, current_user.id, current_user.username, "delete", "product", product.id, f"Producto '{product.name}' eliminado")
    db.delete(product)
    db.commit()
    return {"detail": "Producto eliminado"}


@router.post("/import-csv")
def import_products_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="El archivo debe ser un CSV")

    content = file.file.read().decode('utf-8-sig')
    reader = csv.DictReader(io.StringIO(content))

    imported = 0
    errors = []

    auto_generate = get_setting_or_default(db, "auto_generate_sku") == "true"
    sku_prefix = get_setting_or_default(db, "sku_prefix") or "PROD"
    default_min_stock = int(get_setting_or_default(db, "default_min_stock"))

    for i, row in enumerate(reader, start=2):
        try:
            name = row.get('name', '').strip()
            if not name:
                errors.append(f"Fila {i}: nombre vacio")
                continue

            sku = row.get('sku', '').strip()
            if not sku and auto_generate:
                last = db.query(Product).order_by(Product.id.desc()).first()
                next_num = (last.id + 1) if last else 1
                sku = f"{sku_prefix}-{next_num:04d}"
                while db.query(Product).filter(Product.sku == sku).first():
                    next_num += 1
                    sku = f"{sku_prefix}-{next_num:04d}"

            if sku:
                existing = db.query(Product).filter(Product.sku == sku).first()
                if existing:
                    errors.append(f"Fila {i}: SKU '{sku}' ya existe")
                    continue

            product_data = {
                "sku": sku or None,
                "name": name,
                "description": row.get('description', '').strip() or None,
                "price": float(row.get('price', 0) or 0),
                "min_stock": int(row.get('min_stock', default_min_stock) or default_min_stock),
                "current_stock": int(row.get('current_stock', 0) or 0),
            }

            category_name = row.get('category', '').strip()
            if category_name:
                category = db.query(Category).filter(Category.name == category_name).first()
                if not category:
                    category = Category(name=category_name)
                    db.add(category)
                    db.flush()
                product_data["category_id"] = category.id

            supplier_name = row.get('supplier', '').strip()
            if supplier_name:
                supplier = db.query(Supplier).filter(Supplier.name == supplier_name).first()
                if not supplier:
                    supplier = Supplier(name=supplier_name)
                    db.add(supplier)
                    db.flush()
                product_data["supplier_id"] = supplier.id

            db_product = Product(**product_data)
            db.add(db_product)
            db.commit()
            db.refresh(db_product)
            imported += 1
        except Exception as e:
            errors.append(f"Fila {i}: {str(e)}")
            db.rollback()

    return {"imported": imported, "errors": errors}


@router.get("/categories/", response_model=list[CategoryResponse])
def list_categories(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return db.query(Category).all()


@router.post("/categories/", response_model=CategoryResponse)
def create_category(
    category: CategoryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    existing = db.query(Category).filter(Category.name == category.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="La categoría ya existe")
    db_category = Category(**category.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)

    log_action(db, current_user.id, current_user.username, "create", "category", db_category.id, f"Categoría '{db_category.name}' creada")
    db.commit()

    return db_category


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    category_update: CategoryUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    update_data = category_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(category, key, value)
    db.commit()
    db.refresh(category)

    log_action(db, current_user.id, current_user.username, "update", "category", category.id, f"Categoría '{category.name}' actualizada")
    db.commit()

    return category


@router.delete("/categories/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    if category.products:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar: la categoría tiene productos"
        )

    log_action(db, current_user.id, current_user.username, "delete", "category", category.id, f"Categoría '{category.name}' eliminada")
    db.delete(category)
    db.commit()
    return {"detail": "Categoría eliminada"}
