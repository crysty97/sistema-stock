from app.services.auth import (
    verify_password,
    get_password_hash,
    create_access_token,
    authenticate_user,
    get_current_user,
)
from app.services.stock import update_stock, get_low_stock_products
