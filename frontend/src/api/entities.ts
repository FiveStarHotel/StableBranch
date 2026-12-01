import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type { Entity, EntityCreate, EntityTimeline, EntityUpdate } from './types'

export function projectEntitiesKey(projectId: number) {
  return ['projects', projectId, 'entities'] as const
}

export function entityTimelineKey(entityId: number, eventId: number | null) {
  return ['entities', entityId, 'timeline', eventId] as const
}

export function useProjectEntities(projectId: number) {
  const valid = Number.isInteger(projectId) && projectId > 0
  return useQuery({
    queryKey: projectEntitiesKey(projectId),
    queryFn: () => api<Entity[]>(`/projects/${projectId}/entities`),
    enabled: valid,
  })
}

export function useEntityTimeline(entityId: number | null, eventId: number | null) {
  const valid = entityId !== null && Number.isInteger(entityId) && entityId > 0
  return useQuery({
    queryKey: entityTimelineKey(entityId ?? 0, eventId),
    queryFn: () => {
      const qs = eventId !== null ? `?event_id=${eventId}` : ''
      return api<EntityTimeline>(`/entities/${entityId}/timeline${qs}`)
    },
    enabled: valid,
  })
}

export function createEntity(payload: EntityCreate) {
  return api<Entity>('/entities', { json: payload })
}

export function updateEntity(entityId: number, payload: EntityUpdate) {
  return api<Entity>(`/entities/${entityId}`, { method: 'PATCH', json: payload })
}

export function deleteEntity(entityId: number) {
  return api<void>(`/entities/${entityId}`, { method: 'DELETE' })
}
