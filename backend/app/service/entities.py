from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from backend.app.core.exceptions import CrossProjectRelationError, EventNotFoundError
from backend.app.database.models import Entity
from backend.app.repository import entities as repository_entities
from backend.app.repository import entity_events as repository_entity_events
from backend.app.repository import events as repository_events
from backend.app.repository import projects as repository_projects
from backend.app.schemas.entity import (
    EntityRead,
    EntityUpdate,
    TraitCreate,
    TraitKeyUpdate,
    TraitListRead,
    TraitRead,
    TraitUpdate,
    TraitValueUpdate,
)
from backend.app.schemas.event import EntityTimelineRead
from backend.app.service.story_state import compute_entity_timeline


def _to_read(entity: Entity) -> EntityRead:
    return EntityRead.model_validate(entity)


def _save_traits(entity: Entity, traits: dict) -> None:
    entity.initial_traits = traits
    flag_modified(entity, "initial_traits")


def _require_trait(traits: dict, key: str) -> None:
    if key not in traits:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Trait '{key}' not found")



async def create_entity(
    session: AsyncSession, **fields
) -> EntityRead:
    entity = await repository_entities.create_entity(session, **fields)
    await session.commit()
    await session.refresh(entity)
    return _to_read(entity)


async def list_entities(
    session: AsyncSession, project_id: int
) -> list[EntityRead]:
    entities = await repository_entities.list_entities_by_project(session, project_id)
    return [_to_read(e) for e in entities]


async def get_entity(entity: Entity) -> EntityRead:
    return _to_read(entity)


async def update_entity(
    entity: Entity, payload: EntityUpdate, session: AsyncSession
) -> EntityRead:
    data = payload.model_dump(exclude_unset=True)

    if "project_id" in data:
        if data["project_id"] is None or data["project_id"] != entity.project_id:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Cannot change entity project_id",
            )

    await repository_entities.update_entity_fields(session, entity, **data)
    if "initial_traits" in data:
        flag_modified(entity, "initial_traits")

    await session.commit()
    await session.refresh(entity)
    return _to_read(entity)


async def get_entity_timeline(
    entity: Entity,
    session: AsyncSession,
    event_id: int | None = None,
    current_user_id: int | None = None,
) -> EntityTimelineRead:
    if event_id is not None:
        event = await repository_events.get_event_by_id(session, event_id)
        if event is None:
            raise EventNotFoundError()
        if event.project_id != entity.project_id:
            if current_user_id is not None:
                owner_id = await repository_projects.get_project_owner_id(
                    session, event.project_id
                )
                if owner_id != current_user_id:
                    raise EventNotFoundError()
            raise CrossProjectRelationError(
                "Event and entity must belong to the same project!"
            )

    events = await repository_events.list_events_by_project(session, entity.project_id)
    entity_events = await repository_entity_events.list_by_entity(session, entity.id)
    return compute_entity_timeline(
        entity=entity,
        events=events,
        entity_events=entity_events,
        selected_event_id=event_id,
    )


async def delete_entity(entity: Entity, session: AsyncSession) -> None:
    await repository_entities.delete_entity(session, entity)
    await session.commit()



async def list_traits(entity: Entity) -> TraitListRead:
    return TraitListRead(traits=entity.initial_traits or {})


async def get_trait(entity: Entity, key: str) -> TraitRead:
    traits = entity.initial_traits or {}
    _require_trait(traits, key)
    return TraitRead(key=key, value=traits[key])


async def create_trait(
    entity: Entity, payload: TraitCreate, session: AsyncSession
) -> TraitRead:
    traits = dict(entity.initial_traits or {})

    if payload.key in traits:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Trait '{payload.key}' already exists"
        )

    traits[payload.key] = payload.value
    _save_traits(entity, traits)

    await session.commit()
    await session.refresh(entity)
    return TraitRead(key=payload.key, value=payload.value)


async def update_trait_value(
    entity: Entity, key: str, payload: TraitValueUpdate, session: AsyncSession
) -> TraitRead:
    traits = dict(entity.initial_traits or {})
    _require_trait(traits, key)

    traits[key] = payload.value
    _save_traits(entity, traits)

    await session.commit()
    await session.refresh(entity)
    return TraitRead(key=key, value=payload.value)


async def update_trait_key(
    entity: Entity, key: str, payload: TraitKeyUpdate, session: AsyncSession
) -> TraitRead:
    traits = dict(entity.initial_traits or {})
    _require_trait(traits, key)

    if payload.new_key in traits:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Trait '{payload.new_key}' already exists"
        )

    value = traits.pop(key)
    traits[payload.new_key] = value
    _save_traits(entity, traits)

    await session.commit()
    await session.refresh(entity)
    return TraitRead(key=payload.new_key, value=value)


async def update_trait(
    entity: Entity, key: str, payload: TraitUpdate, session: AsyncSession
) -> TraitRead:
    traits = dict(entity.initial_traits or {})
    _require_trait(traits, key)

    new_key = payload.new_key if payload.new_key is not None else key
    if new_key != key and new_key in traits:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Trait '{new_key}' already exists"
        )

    new_value = payload.value if "value" in payload.model_fields_set else traits[key]

    traits.pop(key)
    traits[new_key] = new_value
    _save_traits(entity, traits)

    await session.commit()
    await session.refresh(entity)
    return TraitRead(key=new_key, value=new_value)


async def delete_trait(
    entity: Entity, key: str, session: AsyncSession
) -> None:
    traits = dict(entity.initial_traits or {})
    _require_trait(traits, key)

    traits.pop(key)
    _save_traits(entity, traits)

    await session.commit()