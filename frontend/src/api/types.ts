// Повторяют Pydantic-схемы из backend/app/schemas

export type Token = {
  access_token: string
  refresh_token: string
  token_type: 'bearer'
}

export type User = {
  id: number
  username: string
  email: string
}

export type UserCreate = {
  username: string
  email: string
  password: string
}

// Тело ошибки 422 от FastAPI
export type ValidationErrorBody = {
  detail: { loc: (string | number)[]; msg: string; type: string }[]
}

export type Project = {
  id: number
  title: string
  description: string
  created_at: string
  updated_at: string
}

export type ProjectCreate = {
  title: string
  description?: string
}

export type ProjectUpdate = {
  title?: string
  description?: string
}

export type TraitValue = string | number | boolean | null
export type TraitsMap = Record<string, TraitValue>

export type Entity = {
  id: number
  name: string
  initial_description: string | null
  initial_traits: TraitsMap | null
  project_id: number
}

export type EntityCreate = {
  name: string
  initial_description?: string | null
  initial_traits?: TraitsMap | null
  project_id: number
}

export type EntityUpdate = {
  name?: string
  initial_description?: string | null
  initial_traits?: TraitsMap | null
}

export type EntityEvent = {
  entity_id: number
  event_id: number
  entity_content_text: string | null
  entity_traits: TraitsMap | null
}

export type EntityEventCreate = {
  entity_id: number
  entity_content_text?: string | null
  entity_traits?: TraitsMap | null
}

export type EntityEventUpdate = {
  entity_content_text?: string | null
  entity_traits?: TraitsMap | null
}

export type StoryEvent = {
  id: number
  title: string | null
  content_text: string | null
  previous_event_id: number | null
  project_id: number
  entity_events: EntityEvent[]
}

export type EventCreate = {
  title?: string | null
  content_text?: string | null
  previous_event_id?: number | null
  project_id: number
}

export type EventUpdate = {
  title?: string | null
  content_text?: string | null
  previous_event_id?: number | null
}

export type EventChainItem = {
  id: number
  title: string | null
  previous_event_id: number | null
}

export type EntityStateInEvent = {
  entity_id: number
  name: string
  initial_description: string | null
  description: string
  initial_traits: TraitsMap
  traits: TraitsMap
  changed_traits: string[]
  removed_traits: string[]
  description_appended: string | null
  is_changed_in_event: boolean
}

export type EventWorldState = {
  event_id: number
  project_id: number
  chain: EventChainItem[]
  entities: EntityStateInEvent[]
}

export type EntityTimelineItem = {
  event_id: number
  event_title: string | null
  entity_content_text: string | null
  entity_traits: TraitsMap | null
  has_changes: boolean
}

export type EntityTimeline = {
  entity_id: number
  name: string
  initial_description: string | null
  initial_traits: TraitsMap
  selected_event_id: number | null
  description: string
  traits: TraitsMap
  changed_traits: string[]
  removed_traits: string[]
  timeline: EntityTimelineItem[]
}
