from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.setting import Setting
from app.routers.auth import get_current_active_user
from app.schemas.setting import SettingResponse, SettingUpdate
from app.services.settings import DEFAULT_SETTINGS, init_default_settings

router = APIRouter(prefix="/settings", tags=["configuración"])


@router.get("/", response_model=list[SettingResponse])
def list_settings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    init_default_settings(db)
    return db.query(Setting).all()


@router.put("/", response_model=list[SettingResponse])
def update_settings(
    updates: list[SettingUpdate],
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    for item in updates:
        setting = db.query(Setting).filter(Setting.key == item.key).first()
        if setting:
            setting.value = item.value
        else:
            default = DEFAULT_SETTINGS.get(item.key)
            setting = Setting(
                key=item.key,
                value=item.value,
                description=default["description"] if default else None
            )
            db.add(setting)
    db.commit()

    return db.query(Setting).all()
