from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.models import Entity


async def get_entity_by_id(session: AsyncSession, entity_id: int) -> Entity | None:
    return await session.get(Entity, entity_id)


async def list_entities_by_project(
    session: AsyncSession, project_id: int ) -> list[Entity]:
    stmt = (
        select(Entity)
        .where(Entity.project_id == project_id)
        .order_by(Entity.id)
    )
    result = await session.scalars(stmt)
    return list(result)


async def create_entity(
    session: AsyncSession,
    name: str,
    project_id: int,
    initial_description: str | None = None,
    initial_traits: dict | None = None, ) -> Entity:
    entity = Entity(
        name=name,
        project_id=project_id,
        initial_description=initial_description,
        initial_traits=initial_traits,
    )
    session.add(entity)
    await session.flush()
    return entity


async def update_entity_fields(
    session: AsyncSession, entity: Entity, **fields ) -> Entity:
    for name, value in fields.items():
        setattr(entity, name, value)
    await session.flush()
    return entity


async def delete_entity(session: AsyncSession, entity: Entity) -> None:
    await session.delete(entity)
    await session.flush()