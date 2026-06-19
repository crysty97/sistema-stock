import html as html_module
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from sqlalchemy.orm import Session

from app.models.product import Product
from app.services.settings import get_setting_or_default


def send_low_stock_email(db: Session, product: Product):
    smtp_host = get_setting_or_default(db, "smtp_host")
    smtp_port = get_setting_or_default(db, "smtp_port")
    smtp_user = get_setting_or_default(db, "smtp_user")
    smtp_password = get_setting_or_default(db, "smtp_password")
    email_recipients = get_setting_or_default(db, "email_recipients")
    company = get_setting_or_default(db, "company_name") or "Stock Control"

    if not all([smtp_host, smtp_port, smtp_user, smtp_password, email_recipients]):
        return False

    try:
        msg = MIMEMultipart()
        msg["From"] = smtp_user
        msg["To"] = email_recipients
        msg["Subject"] = f"Stock Bajo - {html_module.escape(product.name)}"

        safe_company = html_module.escape(company)
        safe_sku = html_module.escape(str(product.sku))
        safe_name = html_module.escape(product.name)

        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #2563EB; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">{safe_company}</h1>
                <p style="margin: 5px 0 0;">Alerta de Stock Bajo</p>
            </div>
            <div style="padding: 20px; background: #f9fafb;">
                <p>Se detectó que el siguiente producto tiene stock bajo:</p>
                <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #ddd;">SKU:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">{safe_sku}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #ddd;">Producto:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">{safe_name}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold; border-bottom: 1px solid #ddd;">Stock Actual:</td><td style="padding: 8px; border-bottom: 1px solid #ddd; color: #dc2626; font-weight: bold;">{product.current_stock}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold;">Stock Mínimo:</td><td style="padding: 8px;">{product.min_stock}</td></tr>
                </table>
                <p style="color: #666; font-size: 12px;">Este es un mensaje automático del sistema de control de inventario.</p>
            </div>
        </body>
        </html>
        """

        msg.attach(MIMEText(html_content, "html"))

        with smtplib.SMTP(smtp_host, int(smtp_port)) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)

        return True
    except Exception as e:
        print(f"Error enviando email: {e}")
        return False


def check_and_send_low_stock_alerts(db: Session, product: Product):
    email_enabled = get_setting_or_default(db, "email_alerts_enabled")
    if email_enabled != "true":
        return

    if product.current_stock <= product.min_stock:
        send_low_stock_email(db, product)
