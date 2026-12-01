from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.models import EntityEvent, Event


async def get_entity_event(
    session: AsyncSession, event_id: int, entity_id: int
) -> EntityEvent | None:
    stmt = (
        select(EntityEvent)
        .where(
            EntityEvent.event_id == event_id,
            EntityEvent.entity_id == entity_id,
        )
        .limit(1)
    )
    return await session.scalar(stmt)


async def list_by_event(
    session: AsyncSession, event_id: int
) -> list[EntityEvent]:
    stmt = (
        select(EntityEvent)
        .where(EntityEvent.event_id == event_id)
        .order_by(EntityEvent.entity_id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def list_by_entity(
    session: AsyncSession, entity_id: int
) -> list[EntityEvent]:
    stmt = (
        select(EntityEvent)
        .where(EntityEvent.entity_id == entity_id)
        .order_by(EntityEvent.event_id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def list_by_project(
    session: AsyncSession, project_id: int
) -> list[EntityEvent]:
    stmt = (
        select(EntityEvent)
        .join(Event, EntityEvent.event_id == Event.id)
        .where(Event.project_id == project_id)
        .order_by(EntityEvent.event_id, EntityEvent.entity_id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def create_entity_event(
    session: AsyncSession,
    event_id: int,
    entity_id: int,
    entity_content_text: str | None = None,
    entity_traits: dict[str, Any] | None = None,
) -> EntityEvent:
    entity_event = EntityEvent(
        event_id=event_id,
        entity_id=entity_id,
        entity_content_text=entity_content_text,
        entity_traits=entity_traits,
    )
    session.add(entity_event)
    await session.flush()
    return entity_event


async def update_entity_event_fields(
    session: AsyncSession, entity_event: EntityEvent, **fields
) -> EntityEvent:
    for name, value in fields.items():
        setattr(entity_event, name, value)
    await session.flush()
    return entity_event


async def delete_entity_event(
    session: AsyncSession, entity_event: EntityEvent
) -> None:
    await session.delete(entity_event)
    await session.flush()


async def delete_by_event(session: AsyncSession, event_id: int) -> None:
    stmt = delete(EntityEvent).where(EntityEvent.event_id == event_id)
    await session.execute(stmt)
    await session.flush()
