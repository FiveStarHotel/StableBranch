from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.exceptions import (
    EventNotFoundError,
    InactiveUserError,
    InvalidAccessToken,
    ProjectNotFoundError,
)
from backend.app.core.security import validate_access_token
from backend.app.database.base import SessionLocal
from backend.app.database.models import Entity, Event, Project, User
from backend.app.repository import entities as repository_entities
from backend.app.repository import events as repository_events
from backend.app.repository import projects as repository_projects
from backend.app.repository import user as repository_user


async def get_session():
    async with SessionLocal() as session:
        yield session

SessionDep = Annotated[AsyncSession, Depends(get_session)]


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

async def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], session: SessionDep):
    try:
        user_id = validate_access_token(token)
    except jwt.InvalidTokenError:
        raise InvalidAccessToken()
    
    user = await repository_user.get_user_by_id(session, user_id)

    if user is None:
        raise InvalidAccessToken()

    if not user.is_active:
        raise InactiveUserError()

    return user

CurrentUserDep = Annotated[User, Depends(get_current_user)]

async def get_owned_entity(
    entity_id: int,
    current_user: CurrentUserDep,
    session: SessionDep,
) -> Entity:
    entity = await repository_entities.get_entity_by_id(session, entity_id)
    if entity is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Entity not found")

    owner_id = await repository_projects.get_project_owner_id(session, entity.project_id)
    if owner_id != current_user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Access denied")

    return entity


OwnedEntityDep = Annotated[Entity, Depends(get_owned_entity)]


async def get_owned_project(
    project_id: int,
    current_user: CurrentUserDep,
    session: SessionDep,
) -> Project:
    project = await repository_projects.get_project_by_id(session, project_id)
    if project is None or project.user_id != current_user.id:
        raise ProjectNotFoundError()

    return project


OwnedProjectDep = Annotated[Project, Depends(get_owned_project)]


async def get_owned_event(
    event_id: int,
    current_user: CurrentUserDep,
    session: SessionDep,
) -> Event:
    event = await repository_events.get_event_by_id(session, event_id)
    if event is None:
        raise EventNotFoundError()

    owner_id = await repository_projects.get_project_owner_id(session, event.project_id)
    if owner_id != current_user.id:
        raise EventNotFoundError()

    return event


OwnedEventDep = Annotated[Event, Depends(get_owned_event)]
