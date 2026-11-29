from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.models import Project


async def get_project_by_id(session: AsyncSession, project_id: int) -> Project | None:
    return await session.get(Project, project_id)


async def get_project_owner_id(session: AsyncSession, project_id: int) -> int | None:
    stmt = select(Project.user_id).where(Project.id == project_id)
    return await session.scalar(stmt)


async def list_projects_by_user(session: AsyncSession, user_id: int) -> list[Project]:
    stmt = (
        select(Project)
        .where(Project.user_id == user_id)
        .order_by(Project.updated_at.desc(), Project.id.desc())
    )
    result = await session.scalars(stmt)
    return list(result)


async def create_project(
    session: AsyncSession,
    user_id: int,
    title: str,
    description: str = "",
) -> Project:
    project = Project(
        user_id=user_id,
        title=title,
        description=description,
    )
    session.add(project)
    await session.flush()
    return project


async def update_project(
    session: AsyncSession,
    project: Project,
    **fields,
) -> Project:
    for name, value in fields.items():
        setattr(project, name, value)
    await session.flush()
    return project


async def delete_project(session: AsyncSession, project: Project) -> None:
    await session.delete(project)
    await session.flush()
