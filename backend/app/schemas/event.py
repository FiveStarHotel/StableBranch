from typing import Any

from pydantic import BaseModel, Field, field_validator


def _validate_traits_dict(v: dict[str, Any] | None) -> dict[str, Any] | None:
    if v is None:
        return v
    cleaned: dict[str, Any] = {}
    for key, value in v.items():
        stripped = key.strip()
        if not stripped:
            raise ValueError("ключ трейта не должен быть пустым")
        if len(stripped) > 128:
            raise ValueError("ключ трейта не должен превышать 128 символов")
        cleaned[stripped] = value
    return cleaned


class EntityEventCreate(BaseModel):
    entity_id: int = Field(gt=0)
    entity_content_text: str | None = Field(default=None, max_length=7000)
    entity_traits: dict[str, Any] | None = Field(default=None)

    model_config = {
        "str_strip_whitespace": True,
        "extra": "forbid",
    }

    @field_validator("entity_traits")
    @classmethod
    def validate_entity_traits(
        cls, v: dict[str, Any] | None
    ) -> dict[str, Any] | None:
        return _validate_traits_dict(v)


class EntityEventUpdate(BaseModel):
    entity_content_text: str | None = Field(default=None, max_length=7000)
    entity_traits: dict[str, Any] | None = Field(default=None)

    model_config = {
        "str_strip_whitespace": True,
        "extra": "forbid",
    }

    @field_validator("entity_traits")
    @classmethod
    def validate_entity_traits(
        cls, v: dict[str, Any] | None
    ) -> dict[str, Any] | None:
        return _validate_traits_dict(v)


class EntityEventRead(BaseModel):
    entity_id: int
    event_id: int
    entity_content_text: str | None = None
    entity_traits: dict[str, Any] | None = None

    model_config = {"from_attributes": True}


class EventCreate(BaseModel):
    title: str | None = Field(default=None, max_length=128)
    content_text: str | None = Field(default=None, max_length=10_000)
    previous_event_id: int | None = Field(default=None, gt=0)
    project_id: int = Field(gt=0)

    model_config = {
        "str_strip_whitespace": True,
        "extra": "forbid",
    }


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=128)
    content_text: str | None = Field(default=None, max_length=10_000)
    previous_event_id: int | None = Field(default=None, gt=0)

    model_config = {
        "str_strip_whitespace": True,
        "extra": "forbid",
    }


class EventRead(BaseModel):
    id: int
    title: str | None = None
    content_text: str | None = None
    previous_event_id: int | None = None
    project_id: int
    entity_events: list[EntityEventRead] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class EventChainItem(BaseModel):
    id: int
    title: str | None = None
    previous_event_id: int | None = None

    model_config = {"from_attributes": True}


class EntityStateInEvent(BaseModel):
    entity_id: int
    name: str
    initial_description: str | None = None
    description: str
    initial_traits: dict[str, Any] = Field(default_factory=dict)
    traits: dict[str, Any] = Field(default_factory=dict)
    changed_traits: list[str] = Field(default_factory=list)
    removed_traits: list[str] = Field(default_factory=list)
    description_appended: str | None = None
    is_changed_in_event: bool = False


class EventWorldStateRead(BaseModel):
    event_id: int
    project_id: int
    chain: list[EventChainItem] = Field(default_factory=list)
    entities: list[EntityStateInEvent] = Field(default_factory=list)


class EntityTimelineItem(BaseModel):
    event_id: int
    event_title: str | None = None
    entity_content_text: str | None = None
    entity_traits: dict[str, Any] | None = None
    has_changes: bool = False


class EntityTimelineRead(BaseModel):
    entity_id: int
    name: str
    initial_description: str | None = None
    initial_traits: dict[str, Any] = Field(default_factory=dict)
    selected_event_id: int | None = None
    description: str
    traits: dict[str, Any] = Field(default_factory=dict)
    changed_traits: list[str] = Field(default_factory=list)
    removed_traits: list[str] = Field(default_factory=list)
    timeline: list[EntityTimelineItem] = Field(default_factory=list)
