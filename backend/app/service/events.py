from collections import defaultdict

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from backend.app.core.exceptions import (
    CrossProjectRelationError,
    EntityAlreadyInEventError,
    EntityEventNotFoundError,
    EntityNotFoundError,
    EventCycleError,
    EventNotFoundError,
    ProjectNotFoundError,
)
from backend.app.database.models import EntityEvent, Event, User
from backend.app.repository import entities as repository_entities
from backend.app.repository import entity_events as repository_entity_events
from backend.app.repository import events as repository_events
from backend.app.repository import projects as repository_projects
from backend.app.schemas.entity import (
    TraitCreate,
    TraitListRead,
    TraitRead,
    TraitUpdate,
)
from backend.app.schemas.event import (
    EntityEventCreate,
    EntityEventRead,
    EntityEventUpdate,
    EventChainItem,
    EventCreate,
    EventRead,
    EventUpdate,
    EventWorldStateRead,
)
from backend.app.service.story_state import (
    build_event_chain,
    compute_world_state,
    would_create_cycle,
)


def _to_entity_event_read(entity_event: EntityEvent) -> EntityEventRead:
    return EntityEventRead.model_validate(entity_event)


def _to_read(
    event: Event, entity_events: list[EntityEvent] | None = None
) -> EventRead:
    return EventRead(
        id=event.id,
        title=event.title,
        content_text=event.content_text,
        previous_event_id=event.previous_event_id,
        project_id=event.project_id,
        entity_events=[
            _to_entity_event_read(ee) for ee in (entity_events or [])
        ],
    )


async def _validate_parent_event(
    session: AsyncSession,
    project_id: int,
    parent_id: int | None,
    current_user_id: int,
    event_id: int | None = None,
) -> None:
    if parent_id is None:
        return

    parent = await repository_events.get_event_by_id(session, parent_id)
    if parent is None:
        raise EventNotFoundError()

    if parent.project_id != project_id:
        owner_id = await repository_projects.get_project_owner_id(
            session, parent.project_id
        )
        if owner_id != current_user_id:
            raise EventNotFoundError()
        raise CrossProjectRelationError(
            "Parent event must belong to the same project!"
        )

    if event_id is not None:
        events = await repository_events.list_events_by_project(session, project_id)
        events_by_id = {ev.id: ev for ev in events}
        if would_create_cycle(event_id, parent_id, events_by_id):
            raise EventCycleError()


async def _require_entity_in_project(
    session: AsyncSession,
    event: Event,
    entity_id: int,
    current_user_id: int,
) -> None:
    entity = await repository_entities.get_entity_by_id(session, entity_id)
    if entity is None:
        raise EntityNotFoundError()

    if entity.project_id != event.project_id:
        owner_id = await repository_projects.get_project_owner_id(
            session, entity.project_id
        )
        if owner_id != current_user_id:
            raise EntityNotFoundError()
        raise CrossProjectRelationError(
            "Entity and event must belong to the same project!"
        )


async def _require_entity_event(
    session: AsyncSession, event_id: int, entity_id: int
) -> EntityEvent:
    entity_event = await repository_entity_events.get_entity_event(
        session, event_id, entity_id
    )
    if entity_event is None:
        raise EntityEventNotFoundError()
    return entity_event


async def list_events(session: AsyncSession, project_id: int) -> list[EventRead]:
    events = await repository_events.list_events_by_project(session, project_id)
    all_ee = await repository_entity_events.list_by_project(session, project_id)
    ee_by_event: dict[int, list[EntityEvent]] = defaultdict(list)
    for ee in all_ee:
        ee_by_event[ee.event_id].append(ee)
    return [_to_read(ev, ee_by_event.get(ev.id)) for ev in events]


async def create_event(
    payload: EventCreate,
    current_user: User,
    session: AsyncSession,
) -> EventRead:
    project = await repository_projects.get_project_by_id(session, payload.project_id)
    if project is None or project.user_id != current_user.id:
        raise ProjectNotFoundError()

    await _validate_parent_event(
        session,
        project_id=payload.project_id,
        parent_id=payload.previous_event_id,
        current_user_id=current_user.id,
    )

    event = await repository_events.create_event(
        session,
        project_id=payload.project_id,
        title=payload.title,
        content_text=payload.content_text,
        previous_event_id=payload.previous_event_id,
    )
    await session.commit()
    await session.refresh(event)
    return _to_read(event)


async def get_event(event: Event, session: AsyncSession) -> EventRead:
    entity_events = await repository_entity_events.list_by_event(session, event.id)
    return _to_read(event, entity_events)


async def update_event(
    event: Event,
    payload: EventUpdate,
    current_user: User,
    session: AsyncSession,
) -> EventRead:
    data = payload.model_dump(exclude_unset=True)

    if "previous_event_id" in data:
        await _validate_parent_event(
            session,
            project_id=event.project_id,
            parent_id=data["previous_event_id"],
            current_user_id=current_user.id,
            event_id=event.id,
        )

    if data:
        await repository_events.update_event_fields(session, event, **data)
        await session.commit()
        await session.refresh(event)

    entity_events = await repository_entity_events.list_by_event(session, event.id)
    return _to_read(event, entity_events)


async def delete_event(event: Event, session: AsyncSession) -> None:
    await repository_events.delete_event(session, event)
    await session.commit()


async def get_event_parents(
    event: Event, session: AsyncSession
) -> list[EventChainItem]:
    events = await repository_events.list_events_by_project(
        session, event.project_id
    )
    chain = build_event_chain(event.id, {ev.id: ev for ev in events})
    return [EventChainItem.model_validate(ev) for ev in chain]


async def get_event_children(
    event: Event, session: AsyncSession
) -> list[EventRead]:
    children = await repository_events.list_child_events(session, event.id)
    all_ee = await repository_entity_events.list_by_project(session, event.project_id)
    ee_by_event: dict[int, list[EntityEvent]] = defaultdict(list)
    for ee in all_ee:
        ee_by_event[ee.event_id].append(ee)
    return [_to_read(ch, ee_by_event.get(ch.id)) for ch in children]


async def get_event_world_state(
    event: Event, session: AsyncSession
) -> EventWorldStateRead:
    events = await repository_events.list_events_by_project(
        session, event.project_id
    )
    entities = await repository_entities.list_entities_by_project(
        session, event.project_id
    )
    entity_events = await repository_entity_events.list_by_project(
        session, event.project_id
    )
    return compute_world_state(event, events, entities, entity_events)


# ── EntityEvent (привязка и изменение сущностей в событии) ──


async def list_event_entities(
    event: Event, session: AsyncSession
) -> list[EntityEventRead]:
    entity_events = await repository_entity_events.list_by_event(session, event.id)
    return [_to_entity_event_read(ee) for ee in entity_events]


async def get_event_entity(
    event: Event, entity_id: int, session: AsyncSession
) -> EntityEventRead:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    return _to_entity_event_read(entity_event)


async def attach_entity_to_event(
    event: Event,
    payload: EntityEventCreate,
    current_user: User,
    session: AsyncSession,
) -> EntityEventRead:
    await _require_entity_in_project(
        session, event, payload.entity_id, current_user.id
    )

    existing = await repository_entity_events.get_entity_event(
        session, event.id, payload.entity_id
    )
    if existing is not None:
        raise EntityAlreadyInEventError()

    entity_event = await repository_entity_events.create_entity_event(
        session,
        event_id=event.id,
        entity_id=payload.entity_id,
        entity_content_text=payload.entity_content_text,
        entity_traits=payload.entity_traits,
    )
    await session.commit()
    await session.refresh(entity_event)
    return _to_entity_event_read(entity_event)


async def update_event_entity(
    event: Event,
    entity_id: int,
    payload: EntityEventUpdate,
    session: AsyncSession,
) -> EntityEventRead:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    data = payload.model_dump(exclude_unset=True)

    if data:
        await repository_entity_events.update_entity_event_fields(
            session, entity_event, **data
        )
        if "entity_traits" in data:
            flag_modified(entity_event, "entity_traits")
        await session.commit()
        await session.refresh(entity_event)

    return _to_entity_event_read(entity_event)


async def detach_entity_from_event(
    event: Event, entity_id: int, session: AsyncSession
) -> None:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    await repository_entity_events.delete_entity_event(session, entity_event)
    await session.commit()


# ── EntityEvent Traits ──


async def list_event_entity_traits(
    event: Event, entity_id: int, session: AsyncSession
) -> TraitListRead:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    return TraitListRead(traits=entity_event.entity_traits or {})


async def create_event_entity_trait(
    event: Event,
    entity_id: int,
    payload: TraitCreate,
    session: AsyncSession,
) -> TraitRead:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    traits = dict(entity_event.entity_traits or {})
    if payload.key in traits:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Trait '{payload.key}' already exists"
        )

    traits[payload.key] = payload.value
    entity_event.entity_traits = traits
    flag_modified(entity_event, "entity_traits")
    await session.commit()
    await session.refresh(entity_event)
    return TraitRead(key=payload.key, value=payload.value)


async def update_event_entity_trait(
    event: Event,
    entity_id: int,
    key: str,
    payload: TraitUpdate,
    session: AsyncSession,
) -> TraitRead:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    traits = dict(entity_event.entity_traits or {})
    if key not in traits:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Trait '{key}' not found")

    new_key = payload.new_key if payload.new_key is not None else key
    if new_key != key and new_key in traits:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Trait '{new_key}' already exists"
        )

    new_value = payload.value if "value" in payload.model_fields_set else traits[key]
    traits.pop(key)
    traits[new_key] = new_value
    entity_event.entity_traits = traits
    flag_modified(entity_event, "entity_traits")
    await session.commit()
    await session.refresh(entity_event)
    return TraitRead(key=new_key, value=new_value)


async def delete_event_entity_trait(
    event: Event,
    entity_id: int,
    key: str,
    session: AsyncSession,
) -> None:
    entity_event = await _require_entity_event(session, event.id, entity_id)
    traits = dict(entity_event.entity_traits or {})
    if key not in traits:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Trait '{key}' not found")

    traits.pop(key)
    entity_event.entity_traits = traits
    flag_modified(entity_event, "entity_traits")
    await session.commit()
