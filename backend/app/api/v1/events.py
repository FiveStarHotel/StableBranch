from fastapi import APIRouter, status

from backend.app.core.dependency import (
    CurrentUserDep,
    OwnedEventDep,
    SessionDep,
    get_owned_project,
)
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
from backend.app.service import events as service_events

router = APIRouter(prefix="/events")


@router.get("", response_model=list[EventRead])
async def list_events(
    project_id: int,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    project = await get_owned_project(project_id, current_user, session)
    return await service_events.list_events(session, project.id)


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
async def create_event(
    payload: EventCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    return await service_events.create_event(payload, current_user, session)


@router.get("/{event_id}", response_model=EventRead)
async def get_event(event: OwnedEventDep, session: SessionDep):
    return await service_events.get_event(event, session)


@router.patch("/{event_id}", response_model=EventRead)
async def update_event(
    event: OwnedEventDep,
    payload: EventUpdate,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    return await service_events.update_event(event, payload, current_user, session)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event: OwnedEventDep, session: SessionDep):
    await service_events.delete_event(event, session)


@router.get("/{event_id}/parents", response_model=list[EventChainItem])
async def get_event_parents(event: OwnedEventDep, session: SessionDep):
    return await service_events.get_event_parents(event, session)


@router.get("/{event_id}/children", response_model=list[EventRead])
async def get_event_children(event: OwnedEventDep, session: SessionDep):
    return await service_events.get_event_children(event, session)


@router.get("/{event_id}/state", response_model=EventWorldStateRead)
async def get_event_world_state(event: OwnedEventDep, session: SessionDep):
    return await service_events.get_event_world_state(event, session)


# ── EntityEvent ──
@router.get("/{event_id}/entities", response_model=list[EntityEventRead])
async def list_event_entities(event: OwnedEventDep, session: SessionDep):
    return await service_events.list_event_entities(event, session)


@router.get("/{event_id}/entities/{entity_id}", response_model=EntityEventRead)
async def get_event_entity(
    event: OwnedEventDep,
    entity_id: int,
    session: SessionDep,
):
    return await service_events.get_event_entity(event, entity_id, session)


@router.post(
    "/{event_id}/entities",
    response_model=EntityEventRead,
    status_code=status.HTTP_201_CREATED,
)
async def attach_entity_to_event(
    event: OwnedEventDep,
    payload: EntityEventCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    return await service_events.attach_entity_to_event(
        event, payload, current_user, session
    )


@router.patch("/{event_id}/entities/{entity_id}", response_model=EntityEventRead)
async def update_event_entity(
    event: OwnedEventDep,
    entity_id: int,
    payload: EntityEventUpdate,
    session: SessionDep,
):
    return await service_events.update_event_entity(
        event, entity_id, payload, session
    )


@router.delete(
    "/{event_id}/entities/{entity_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def detach_entity_from_event(
    event: OwnedEventDep,
    entity_id: int,
    session: SessionDep,
):
    await service_events.detach_entity_from_event(event, entity_id, session)


# ── EntityEvent Traits ──
@router.get(
    "/{event_id}/entities/{entity_id}/traits",
    response_model=TraitListRead,
)
async def list_event_entity_traits(
    event: OwnedEventDep,
    entity_id: int,
    session: SessionDep,
):
    return await service_events.list_event_entity_traits(event, entity_id, session)


@router.post(
    "/{event_id}/entities/{entity_id}/traits",
    response_model=TraitRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_event_entity_trait(
    event: OwnedEventDep,
    entity_id: int,
    payload: TraitCreate,
    session: SessionDep,
):
    return await service_events.create_event_entity_trait(
        event, entity_id, payload, session
    )


@router.patch(
    "/{event_id}/entities/{entity_id}/traits/{key}",
    response_model=TraitRead,
)
async def update_event_entity_trait(
    event: OwnedEventDep,
    entity_id: int,
    key: str,
    payload: TraitUpdate,
    session: SessionDep,
):
    return await service_events.update_event_entity_trait(
        event, entity_id, key, payload, session
    )


@router.delete(
    "/{event_id}/entities/{entity_id}/traits/{key}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_event_entity_trait(
    event: OwnedEventDep,
    entity_id: int,
    key: str,
    session: SessionDep,
):
    await service_events.delete_event_entity_trait(event, entity_id, key, session)
