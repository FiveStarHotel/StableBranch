from typing import Any, Optional
from pydantic import BaseModel, Field, field_validator

class EntityBase(BaseModel):
    name: str = Field(min_length=3, max_length=128)
    initial_description: Optional[str] = Field(default=None, max_length=7000)
    initial_traits: Optional[dict[str, Any]] = Field(default=None)
    project_id: int

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("name не должен быть пустым")
        return v.strip()


class EntityCreate(EntityBase):
    pass


class EntityRead(EntityBase):
    id: int

    model_config = {"from_attributes": True}


class EntityUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=3, max_length=128)
    initial_description: Optional[str] = Field(default=None, max_length=7000)
    initial_traits: Optional[dict[str, Any]] = Field(default=None)
    project_id: Optional[int] = Field(default=None)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("name не должен быть пустым")
        return v.strip() if v is not None else v


class EntityDelete(BaseModel):
    id: int

def _validate_key(key: str) -> str:
    if not key or not key.strip():
        raise ValueError("ключ трейта не должен быть пустым")
    return key.strip()


class TraitCreate(BaseModel):
    key: str = Field(min_length=1, max_length=128)
    value: Any = Field(examples=[10])

    @field_validator("key")
    @classmethod
    def key_valid(cls, v: str) -> str:
        return _validate_key(v)


class TraitDelete(BaseModel):
    key: str = Field(min_length=1, max_length=128)

    @field_validator("key")
    @classmethod
    def key_valid(cls, v: str) -> str:
        return _validate_key(v)


class TraitValueUpdate(BaseModel):
    value: Any = Field(examples=[15])


class TraitKeyUpdate(BaseModel):
    new_key: str = Field(min_length=1, max_length=128)

    @field_validator("new_key")
    @classmethod
    def key_valid(cls, v: str) -> str:
        return _validate_key(v)


class TraitUpdate(BaseModel):
    new_key: Optional[str] = Field(default=None, min_length=1, max_length=128)
    value: Optional[Any] = None

    @field_validator("new_key")
    @classmethod
    def key_valid(cls, v: Optional[str]) -> Optional[str]:
        return _validate_key(v) if v is not None else v


class TraitRead(BaseModel):
    key: str
    value: Any


class TraitListRead(BaseModel):
    traits: dict[str, Any] = Field(default_factory=dict)