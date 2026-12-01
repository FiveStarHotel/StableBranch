from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.models import Event


async def get_event_by_id(session: AsyncSession, event_id: int) -> Event | None:
    return await session.get(Event, event_id)


async def list_events_by_project(
    session: AsyncSession, project_id: int
) -> list[Event]:
    stmt = (
        select(Event)
        .where(Event.project_id == project_id)
        .order_by(Event.id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def list_child_events(
    session: AsyncSession, event_id: int
) -> list[Event]:
    stmt = (
        select(Event)
        .where(Event.previous_event_id == event_id)
        .order_by(Event.id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def create_event(
    session: AsyncSession,
    project_id: int,
    title: str | None = None,
    content_text: str | None = None,
    previous_event_id: int | None = None,
) -> Event:
    event = Event(
        project_id=project_id,
        title=title,
        content_text=content_text,
        previous_event_id=previous_event_id,
    )
    session.add(event)
    await session.flush()
    return event


async def update_event_fields(
    session: AsyncSession, event: Event, **fields
) -> Event:
    for name, value in fields.items():
        setattr(event, name, value)
    await session.flush()
    return event


async def detach_child_events(session: AsyncSession, event_id: int) -> None:
    stmt = (
        update(Event)
        .where(Event.previous_event_id == event_id)
        .values(previous_event_id=None)
    )
    await session.execute(stmt)
    await session.flush()


async def delete_event(session: AsyncSession, event: Event) -> None:
    await detach_child_events(session, event.id)
    await session.delete(event)
    await session.flush()
