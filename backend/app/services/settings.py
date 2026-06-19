from sqlalchemy.orm import Session

from app.models.setting import Setting

DEFAULT_SETTINGS = {
    "low_stock_threshold": {"value": "10", "description": "Umbral para alertas de stock bajo (valor por defecto de productos nuevos)"},
    "company_name": {"value": "", "description": "Nombre de la empresa"},
    "currency_symbol": {"value": "$", "description": "Símbolo de moneda"},
    "low_stock_alert_enabled": {"value": "true", "description": "Mostrar alertas de stock bajo en el dashboard"},
    "show_stock_column": {"value": "true", "description": "Mostrar columna de stock en tablas"},
    "default_min_stock": {"value": "10", "description": "Stock mínimo por defecto al crear productos nuevos"},
    "auto_generate_sku": {"value": "true", "description": "Generar SKU automáticamente si está vacío"},
    "sku_prefix": {"value": "PROD", "description": "Prefijo para SKU auto-generado"},
    "email_alerts_enabled": {"value": "false", "description": "Enviar alertas de stock bajo por correo electrónico"},
    "smtp_host": {"value": "", "description": "Servidor SMTP (ej: smtp.gmail.com)"},
    "smtp_port": {"value": "587", "description": "Puerto SMTP (ej: 587)"},
    "smtp_user": {"value": "", "description": "Usuario/correo SMTP"},
    "smtp_password": {"value": "", "description": "Contraseña SMTP"},
    "email_recipients": {"value": "", "description": "Correos destinatarios (separados por coma)"},
    "allow_registration": {"value": "false", "description": "Permitir registro de nuevos usuarios"},
}


def get_setting(db: Session, key: str) -> str | None:
    setting = db.query(Setting).filter(Setting.key == key).first()
    return setting.value if setting else None


def get_setting_or_default(db: Session, key: str) -> str:
    value = get_setting(db, key)
    if value is not None:
        return value
    default = DEFAULT_SETTINGS.get(key)
    return default["value"] if default else ""


def init_default_settings(db: Session):
    existing = {s.key for s in db.query(Setting.key).all()}
    for key, info in DEFAULT_SETTINGS.items():
        if key not in existing:
            db.add(Setting(key=key, value=info["value"], description=info["description"]))
    db.commit()
