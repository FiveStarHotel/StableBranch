from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.models import Project, User
from backend.app.repository import projects as repository_projects
from backend.app.schemas.project import ProjectCreate, ProjectRead, ProjectUpdate


async def list_projects(user: User, session: AsyncSession) -> list[ProjectRead]:
    projects = await repository_projects.list_projects_by_user(session, user.id)
    return [ProjectRead.model_validate(project) for project in projects]


async def create_project(
    payload: ProjectCreate,
    user: User,
    session: AsyncSession,
) -> ProjectRead:
    project = await repository_projects.create_project(
        session,
        user_id=user.id,
        title=payload.title,
        description=payload.description,
    )
    await session.commit()
    await session.refresh(project)
    return ProjectRead.model_validate(project)


def get_project(project: Project) -> ProjectRead:
    return ProjectRead.model_validate(project)


async def update_project(
    payload: ProjectUpdate,
    project: Project,
    session: AsyncSession,
) -> ProjectRead:
    data = payload.model_dump(exclude_unset=True)
    if data:
        await repository_projects.update_project(session, project, **data)
        await session.commit()
        await session.refresh(project)
    return ProjectRead.model_validate(project)


async def delete_project(project: Project, session: AsyncSession) -> None:
    await repository_projects.delete_project(session, project)
    await session.commit()
