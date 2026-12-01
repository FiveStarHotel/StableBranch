import type { StoryEvent } from '../../api/types'

export type NodePos = { x: number; y: number }

export function formatRussianCount(count: number, one: string, few: string, many: string): string {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) return `${count} ${many}`
  if (mod10 === 1) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

export function formatTraitCount(count: number): string {
  return formatRussianCount(count, 'трейт', 'трейта', 'трейтов')
}

export function getAncestorChain(selectedEventId: number | null, events: StoryEvent[]): StoryEvent[] {
  if (selectedEventId === null) return []
  const byId = new Map(events.map((e) => [e.id, e]))
  const chain: StoryEvent[] = []
  const visited = new Set<number>()
  let currId: number | null = selectedEventId

  while (currId !== null && !visited.has(currId)) {
    const ev = byId.get(currId)
    if (!ev) break
    visited.add(currId)
    chain.push(ev)
    currId = ev.previous_event_id
  }

  chain.reverse()
  return chain
}

export function getActiveEdgeIds(selectedEventId: number | null, events: StoryEvent[]): Set<string> {
  const chain = getAncestorChain(selectedEventId, events)
  const active = new Set<string>()
  for (let i = 1; i < chain.length; i++) {
    const parent = chain[i - 1]
    const child = chain[i]
    if (child.previous_event_id === parent.id) {
      active.add(`e-${parent.id}-${child.id}`)
    }
  }
  return active
}

export function getDescendantEventIds(rootId: number, events: StoryEvent[]): Set<number> {
  const childrenByParent = new Map<number, number[]>()
  for (const ev of events) {
    if (ev.previous_event_id !== null) {
      const list = childrenByParent.get(ev.previous_event_id) ?? []
      list.push(ev.id)
      childrenByParent.set(ev.previous_event_id, list)
    }
  }
  const descendants = new Set<number>()
  const queue = [...(childrenByParent.get(rootId) ?? [])]
  while (queue.length > 0) {
    const id = queue.shift()!
    if (descendants.has(id)) continue
    descendants.add(id)
    for (const childId of childrenByParent.get(id) ?? []) {
      queue.push(childId)
    }
  }
  return descendants
}

/**
 * Вычисляет аккуратную горизонтальную древовидную раскладку событий (слева направо).
 */
export function computeAutoLayout(events: StoryEvent[]): Record<number, NodePos> {
  const positions: Record<number, NodePos> = {}
  if (events.length === 0) return positions

  const byId = new Map(events.map((e) => [e.id, e]))
  const childrenMap = new Map<number, StoryEvent[]>()
  const roots: StoryEvent[] = []

  for (const ev of events) {
    if (ev.previous_event_id !== null && byId.has(ev.previous_event_id)) {
      const list = childrenMap.get(ev.previous_event_id) ?? []
      list.push(ev)
      childrenMap.set(ev.previous_event_id, list)
    } else {
      roots.push(ev)
    }
  }

  const X_STEP = 280
  const Y_STEP = 176
  const START_X = 48
  const START_Y = 48

  let nextLeafY = START_Y
  const visited = new Set<number>()

  function placeSubtree(ev: StoryEvent, depth: number): number {
    if (visited.has(ev.id)) return nextLeafY
    visited.add(ev.id)

    const children = childrenMap.get(ev.id) ?? []
    if (children.length === 0) {
      const y = nextLeafY
      nextLeafY += Y_STEP
      positions[ev.id] = { x: START_X + depth * X_STEP, y }
      return y
    }

    const childYs = children.map((child) => placeSubtree(child, depth + 1))
    const avgY = (childYs[0] + childYs[childYs.length - 1]) / 2
    positions[ev.id] = { x: START_X + depth * X_STEP, y: avgY }
    return avgY
  }

  for (const root of roots) {
    placeSubtree(root, 0)
  }

  // На случай несвязанных циклов/сирот
  for (const ev of events) {
    if (!visited.has(ev.id)) {
      placeSubtree(ev, 0)
    }
  }

  return positions
}

const STORAGE_PREFIX = 'sb_event_positions_'

export function loadSavedPositions(projectId: number): Record<number, NodePos> {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${projectId}`)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, NodePos>
    const result: Record<number, NodePos> = {}
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k)
      if (Number.isInteger(id) && v && typeof v.x === 'number' && typeof v.y === 'number') {
        result[id] = v
      }
    }
    return result
  } catch {
    return {}
  }
}

export function savePositions(projectId: number, positions: Record<number, NodePos>): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${projectId}`, JSON.stringify(positions))
  } catch {
    // ignore storage quota errors
  }
}
