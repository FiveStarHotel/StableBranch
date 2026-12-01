import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type {
  EntityEvent,
  EntityEventCreate,
  EntityEventUpdate,
  EventCreate,
  EventUpdate,
  EventWorldState,
  StoryEvent,
} from './types'

export function projectEventsKey(projectId: number) {
  return ['projects', projectId, 'events'] as const
}

export function eventWorldStateKey(eventId: number) {
  return ['events', 'state', eventId] as const
}

export function useProjectEvents(projectId: number) {
  const valid = Number.isInteger(projectId) && projectId > 0
  return useQuery({
    queryKey: projectEventsKey(projectId),
    queryFn: () => api<StoryEvent[]>(`/projects/${projectId}/events`),
    enabled: valid,
  })
}

export function useEventWorldState(eventId: number | null) {
  const valid = eventId !== null && Number.isInteger(eventId) && eventId > 0
  return useQuery({
    queryKey: eventWorldStateKey(eventId ?? 0),
    queryFn: () => api<EventWorldState>(`/events/${eventId}/state`),
    enabled: valid,
  })
}

export function createEvent(payload: EventCreate) {
  return api<StoryEvent>('/events', { json: payload })
}

export function updateEvent(eventId: number, payload: EventUpdate) {
  return api<StoryEvent>(`/events/${eventId}`, { method: 'PATCH', json: payload })
}

export function deleteEvent(eventId: number) {
  return api<void>(`/events/${eventId}`, { method: 'DELETE' })
}

export function attachEntityToEvent(eventId: number, payload: EntityEventCreate) {
  return api<EntityEvent>(`/events/${eventId}/entities`, { json: payload })
}

export function updateEventEntity(eventId: number, entityId: number, payload: EntityEventUpdate) {
  return api<EntityEvent>(`/events/${eventId}/entities/${entityId}`, {
    method: 'PATCH',
    json: payload,
  })
}

export function detachEntityFromEvent(eventId: number, entityId: number) {
  return api<void>(`/events/${eventId}/entities/${entityId}`, { method: 'DELETE' })
}
