from fastapi import APIRouter, status

from backend.app.core.dependency import CurrentUserDep, OwnedProjectDep, SessionDep
from backend.app.schemas.entity import EntityRead
from backend.app.schemas.event import EventRead
from backend.app.schemas.project import ProjectCreate, ProjectRead, ProjectUpdate
from backend.app.service import entities as service_entities
from backend.app.service import events as service_events
from backend.app.service import projects as service_projects

router = APIRouter(prefix="/projects")


@router.get("", response_model=list[ProjectRead])
async def list_projects(current_user: CurrentUserDep, session: SessionDep):
    return await service_projects.list_projects(current_user, session)


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    return await service_projects.create_project(payload, current_user, session)


@router.get("/{project_id}", response_model=ProjectRead)
async def get_project(project: OwnedProjectDep):
    return service_projects.get_project(project)


@router.patch("/{project_id}", response_model=ProjectRead)
async def update_project(
    payload: ProjectUpdate,
    project: OwnedProjectDep,
    session: SessionDep,
):
    return await service_projects.update_project(payload, project, session)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project: OwnedProjectDep, session: SessionDep):
    await service_projects.delete_project(project, session)


@router.get("/{project_id}/entities", response_model=list[EntityRead])
async def list_project_entities(project: OwnedProjectDep, session: SessionDep):
    return await service_entities.list_entities(session, project.id)


@router.get("/{project_id}/events", response_model=list[EventRead])
async def list_project_events(project: OwnedProjectDep, session: SessionDep):
    return await service_events.list_events(session, project.id)
