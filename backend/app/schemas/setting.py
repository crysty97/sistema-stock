from pydantic import BaseModel


class SettingBase(BaseModel):
    key: str
    value: str
    description: str | None = None


class SettingUpdateItem(BaseModel):
    key: str
    value: str


class SettingUpdate(SettingUpdateItem):
    pass


class SettingResponse(SettingBase):
    id: int

    class Config:
        from_attributes = True


class SettingsBatchUpdate(BaseModel):
    settings: list[SettingUpdateItem]
