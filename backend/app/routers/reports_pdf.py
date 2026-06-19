import io
from datetime import datetime

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.movement import Movement
from app.models.product import Product
from app.routers.auth import get_current_active_user
from app.services.settings import get_setting_or_default

router = APIRouter(prefix="/reports", tags=["reportes"])


def _generate_pdf(title: str, headers: list[str], rows: list[list[str]], company: str = "") -> bytes:
    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    except ImportError:
        raise RuntimeError("reportlab no está instalado. Ejecute: pip install reportlab")

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), rightMargin=1.5*cm, leftMargin=1.5*cm, topMargin=2*cm, bottomMargin=1.5*cm)
    elements = []

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('CustomTitle', parent=styles['Heading1'], fontSize=16, spaceAfter=12)
    company_style = ParagraphStyle('Company', parent=styles['Normal'], fontSize=10, textColor=colors.grey, spaceAfter=6)
    date_style = ParagraphStyle('Date', parent=styles['Normal'], fontSize=9, textColor=colors.grey, spaceAfter=20)

    if company:
        elements.append(Paragraph(company, company_style))
    elements.append(Paragraph(title, title_style))
    elements.append(Paragraph(f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}", date_style))

    if rows:
        table_data = [headers] + rows
        col_count = len(headers)
        col_widths = [None] * col_count
        table = Table(table_data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2563EB')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 1), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 5),
            ('BACKGROUND', (0, 1), (-1, -1), colors.white),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F3F4F6')]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
        ]))
        elements.append(table)
    else:
        elements.append(Paragraph("No hay datos para mostrar", styles['Normal']))

    doc.build(elements)
    buf.seek(0)
    return buf.read()


@router.get("/inventory/pdf")
def export_inventory_pdf(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    company = get_setting_or_default(db, "company_name")
    currency = get_setting_or_default(db, "currency_symbol")
    products = db.query(Product).order_by(Product.name).all()

    headers = ["SKU", "Nombre", "Categoría", "Stock", "Mínimo", f"Precio ({currency})", "Valor"]
    rows = []
    for p in products:
        cat_name = p.category.name if p.category else "-"
        valor = float(p.price) * p.current_stock
        rows.append([
            p.sku,
            p.name,
            cat_name,
            str(p.current_stock),
            str(p.min_stock),
            f"{currency}{float(p.price):.2f}",
            f"{currency}{valor:.2f}",
        ])

    pdf = _generate_pdf("Reporte de Inventario", headers, rows, company)
    return StreamingResponse(
        io.BytesIO(pdf),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=reporte_inventario.pdf"}
    )


@router.get("/movements/pdf")
def export_movements_pdf(
    start_date: str | None = None,
    end_date: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    company = get_setting_or_default(db, "company_name")
    currency = get_setting_or_default(db, "currency_symbol")
    query = db.query(Movement)

    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            query = query.filter(Movement.date >= start_dt)
        except ValueError:
            pass
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(Movement.date <= end_dt)
        except ValueError:
            pass

    total_count = query.count()
    limited = total_count > 500
    movements = query.order_by(Movement.date.desc()).limit(500).all()

    headers = ["Fecha", "Producto", "SKU", "Tipo", "Cantidad", "Notas"]
    rows = []
    for m in movements:
        rows.append([
            m.date.strftime("%d/%m/%Y %H:%M") if m.date else "-",
            m.product.name if m.product else "-",
            m.product.sku if m.product else "-",
            m.type.capitalize(),
            str(m.quantity),
            (m.notes or "-")[:50],
        ])

    title = "Reporte de Movimientos"
    if limited:
        title += f" (Mostrando los primeros 500 de {total_count} registros)"
    pdf = _generate_pdf(title, headers, rows, company)
    return StreamingResponse(
        io.BytesIO(pdf),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=reporte_movimientos.pdf"}
    )


@router.get("/low-stock/pdf")
def export_low_stock_pdf(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    company = get_setting_or_default(db, "company_name")
    currency = get_setting_or_default(db, "currency_symbol")
    threshold = int(get_setting_or_default(db, "low_stock_threshold"))
    products = db.query(Product).filter(Product.current_stock <= threshold).order_by(Product.current_stock).all()

    headers = ["SKU", "Nombre", "Categoría", "Stock Actual", "Stock Mínimo", "Déficit"]
    rows = []
    for p in products:
        cat_name = p.category.name if p.category else "-"
        deficit = p.min_stock - p.current_stock
        rows.append([
            p.sku,
            p.name,
            cat_name,
            str(p.current_stock),
            str(p.min_stock),
            str(max(0, deficit)),
        ])

    pdf = _generate_pdf("Reporte de Stock Bajo", headers, rows, company)
    return StreamingResponse(
        io.BytesIO(pdf),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=reporte_stock_bajo.pdf"}
    )
