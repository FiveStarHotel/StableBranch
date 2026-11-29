import { useQuery } from '@tanstack/react-query'

import { api } from './client'
import type { Project, ProjectCreate, ProjectUpdate } from './types'

export const projectsKey = ['projects'] as const

export function projectKey(id: number) {
  return ['projects', id] as const
}

export function useProjects() {
  return useQuery({
    queryKey: projectsKey,
    queryFn: () => api<Project[]>('/projects'),
  })
}

export function useProject(id: number) {
  const valid = Number.isInteger(id) && id > 0
  return useQuery({
    queryKey: projectKey(id),
    queryFn: () => api<Project>(`/projects/${id}`),
    enabled: valid,
  })
}

export function createProject(payload: ProjectCreate) {
  return api<Project>('/projects', { json: payload })
}

export function updateProject(id: number, payload: ProjectUpdate) {
  return api<Project>(`/projects/${id}`, { method: 'PATCH', json: payload })
}

export function deleteProject(id: number) {
  return api<void>(`/projects/${id}`, { method: 'DELETE' })
}
