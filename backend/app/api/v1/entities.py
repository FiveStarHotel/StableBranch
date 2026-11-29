from fastapi import APIRouter, status

from backend.app.core.dependency import (
    CurrentUserDep, OwnedEntityDep, SessionDep,
)
from backend.app.schemas.entity import (
    EntityCreate, EntityRead, EntityUpdate, TraitCreate,
    TraitKeyUpdate, TraitListRead, TraitRead, TraitUpdate, TraitValueUpdate,
)
from backend.app.service import entities as service_entities

router = APIRouter(prefix="/entities")


@router.post("", response_model=EntityRead, status_code=status.HTTP_201_CREATED)
async def create_entity(
    payload: EntityCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
):
    return await service_entities.create_entity(session, **payload.model_dump())


@router.get("/{entity_id}", response_model=EntityRead)
async def get_entity(entity: OwnedEntityDep):
    return await service_entities.get_entity(entity)


@router.patch("/{entity_id}", response_model=EntityRead)
async def update_entity(
    entity: OwnedEntityDep,
    payload: EntityUpdate,
    session: SessionDep,
):
    return await service_entities.update_entity(entity, payload, session)


@router.delete("/{entity_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entity(entity: OwnedEntityDep, session: SessionDep):
    await service_entities.delete_entity(entity, session)


# ── Traits ──
@router.get("/{entity_id}/traits", response_model=TraitListRead)
async def list_traits(entity: OwnedEntityDep):
    return await service_entities.list_traits(entity)


@router.get("/{entity_id}/traits/{key}", response_model=TraitRead)
async def get_trait(entity: OwnedEntityDep, key: str):
    return await service_entities.get_trait(entity, key)


@router.post(
    "/{entity_id}/traits",
    response_model=TraitRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_trait(
    entity: OwnedEntityDep,
    payload: TraitCreate,
    session: SessionDep,
):
    return await service_entities.create_trait(entity, payload, session)


@router.patch("/{entity_id}/traits/{key}/value", response_model=TraitRead)
async def update_trait_value(
    entity: OwnedEntityDep,
    key: str,
    payload: TraitValueUpdate,
    session: SessionDep,
):
    return await service_entities.update_trait_value(entity, key, payload, session)


@router.patch("/{entity_id}/traits/{key}/key", response_model=TraitRead)
async def update_trait_key(
    entity: OwnedEntityDep,
    key: str,
    payload: TraitKeyUpdate,
    session: SessionDep,
):
    return await service_entities.update_trait_key(entity, key, payload, session)


@router.patch("/{entity_id}/traits/{key}", response_model=TraitRead)
async def update_trait(
    entity: OwnedEntityDep,
    key: str,
    payload: TraitUpdate,
    session: SessionDep,
):
    return await service_entities.update_trait(entity, key, payload, session)


@router.delete("/{entity_id}/traits/{key}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trait(entity: OwnedEntityDep, key: str, session: SessionDep):
    await service_entities.delete_trait(entity, key, session)