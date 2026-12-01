from collections.abc import Iterable
from typing import Any

from backend.app.database.models import Entity, EntityEvent, Event
from backend.app.schemas.event import (
    EntityStateInEvent,
    EntityTimelineItem,
    EntityTimelineRead,
    EventChainItem,
    EventWorldStateRead,
)


def would_create_cycle(
    event_id: int,
    new_parent_id: int | None,
    events_by_id: dict[int, Event],
) -> bool:
    """Проверяет, приведёт ли установка new_parent_id к циклу в дереве событий."""
    if new_parent_id is None:
        return False
    if new_parent_id == event_id:
        return True

    visited: set[int] = {event_id}
    curr_id: int | None = new_parent_id
    while curr_id is not None:
        if curr_id in visited:
            return True
        visited.add(curr_id)
        curr_event = events_by_id.get(curr_id)
        if curr_event is None:
            break
        curr_id = curr_event.previous_event_id
    return False


def build_event_chain(
    target_event_id: int,
    events_by_id: dict[int, Event],
) -> list[Event]:
    """Строит упорядоченную цепочку событий от корня до target_event_id."""
    chain: list[Event] = []
    visited: set[int] = set()
    curr_id: int | None = target_event_id

    while curr_id is not None and curr_id not in visited:
        ev = events_by_id.get(curr_id)
        if ev is None:
            break
        visited.add(curr_id)
        chain.append(ev)
        curr_id = ev.previous_event_id

    chain.reverse()
    return chain


def _apply_entity_changes_along_chain(
    entity: Entity,
    chain: list[Event],
    target_event_id: int,
    ee_map: dict[tuple[int, int], EntityEvent],
) -> tuple[EntityStateInEvent, list[EntityTimelineItem]]:
    initial_desc = entity.initial_description or ""
    desc_parts: list[str] = [initial_desc] if initial_desc else []
    initial_traits = dict(entity.initial_traits or {})
    traits = dict(initial_traits)

    changed_traits_here: list[str] = []
    removed_traits_here: list[str] = []
    description_appended_here: str | None = None
    is_changed_here = False
    timeline: list[EntityTimelineItem] = []

    for ev in chain:
        ee = ee_map.get((entity.id, ev.id))
        if ee is None:
            timeline.append(
                EntityTimelineItem(
                    event_id=ev.id,
                    event_title=ev.title,
                    entity_content_text=None,
                    entity_traits=None,
                    has_changes=False,
                )
            )
            continue

        if ee.entity_content_text:
            desc_parts.append(ee.entity_content_text)

        ev_changed: list[str] = []
        ev_removed: list[str] = []
        if ee.entity_traits:
            for key, value in ee.entity_traits.items():
                if value is None:
                    traits.pop(key, None)
                    ev_removed.append(key)
                else:
                    traits[key] = value
                    ev_changed.append(key)

        has_changes = bool(ee.entity_content_text or ee.entity_traits)
        timeline.append(
            EntityTimelineItem(
                event_id=ev.id,
                event_title=ev.title,
                entity_content_text=ee.entity_content_text,
                entity_traits=dict(ee.entity_traits) if ee.entity_traits is not None else None,
                has_changes=has_changes,
            )
        )

        if ev.id == target_event_id:
            is_changed_here = True
            changed_traits_here = ev_changed
            removed_traits_here = ev_removed
            description_appended_here = ee.entity_content_text

    state = EntityStateInEvent(
        entity_id=entity.id,
        name=entity.name,
        initial_description=entity.initial_description,
        description="\n".join(desc_parts),
        initial_traits=initial_traits,
        traits=traits,
        changed_traits=changed_traits_here,
        removed_traits=removed_traits_here,
        description_appended=description_appended_here,
        is_changed_in_event=is_changed_here,
    )
    return state, timeline


def compute_world_state(
    target_event: Event,
    events: Iterable[Event],
    entities: Iterable[Entity],
    entity_events: Iterable[EntityEvent],
) -> EventWorldStateRead:
    """Вычисляет состояние всех сущностей проекта после target_event."""
    events_by_id = {ev.id: ev for ev in events}
    ee_map = {(ee.entity_id, ee.event_id): ee for ee in entity_events}
    chain = build_event_chain(target_event.id, events_by_id)

    entity_states = [
        _apply_entity_changes_along_chain(entity, chain, target_event.id, ee_map)[0]
        for entity in entities
    ]

    return EventWorldStateRead(
        event_id=target_event.id,
        project_id=target_event.project_id,
        chain=[EventChainItem.model_validate(ev) for ev in chain],
        entities=entity_states,
    )


def compute_entity_timeline(
    entity: Entity,
    events: Iterable[Event],
    entity_events: Iterable[EntityEvent],
    selected_event_id: int | None = None,
) -> EntityTimelineRead:
    """Вычисляет состояние и ленту изменений сущности (на событии или по всем событиям)."""
    events_by_id = {ev.id: ev for ev in events}
    ee_map = {(ee.entity_id, ee.event_id): ee for ee in entity_events}

    if selected_event_id is not None:
        chain = build_event_chain(selected_event_id, events_by_id)
        state, timeline = _apply_entity_changes_along_chain(
            entity, chain, selected_event_id, ee_map
        )
        return EntityTimelineRead(
            entity_id=entity.id,
            name=entity.name,
            initial_description=entity.initial_description,
            initial_traits=state.initial_traits,
            selected_event_id=selected_event_id,
            description=state.description,
            traits=state.traits,
            changed_traits=state.changed_traits,
            removed_traits=state.removed_traits,
            timeline=timeline,
        )

    initial_traits = dict(entity.initial_traits or {})
    timeline: list[EntityTimelineItem] = []
    for ev in events_by_id.values():
        ee = ee_map.get((entity.id, ev.id))
        if ee is not None:
            timeline.append(
                EntityTimelineItem(
                    event_id=ev.id,
                    event_title=ev.title,
                    entity_content_text=ee.entity_content_text,
                    entity_traits=dict(ee.entity_traits) if ee.entity_traits is not None else None,
                    has_changes=bool(ee.entity_content_text or ee.entity_traits),
                )
            )

    return EntityTimelineRead(
        entity_id=entity.id,
        name=entity.name,
        initial_description=entity.initial_description,
        initial_traits=initial_traits,
        selected_event_id=None,
        description=entity.initial_description or "",
        traits=initial_traits,
        changed_traits=[],
        removed_traits=[],
        timeline=timeline,
    )
