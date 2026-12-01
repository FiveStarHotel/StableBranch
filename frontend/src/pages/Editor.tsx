import { Box, Button, Center, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { Plus } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'

import { ApiError, commonErrorMessage } from '../api/client'
import { useProjectEntities } from '../api/entities'
import { createEvent, projectEventsKey, updateEvent, useProjectEvents } from '../api/events'
import { useProject } from '../api/projects'
import { AppHeader } from '../components/AppHeader'
import { EntityOverlayModal } from '../features/editor/EntityOverlayModal'
import { EntitySidebar } from '../features/editor/EntitySidebar'
import { EventOverlayModal } from '../features/editor/EventOverlayModal'
import { StoryCanvas } from '../features/editor/StoryCanvas'
import { WorldStatePanel } from '../features/editor/WorldStatePanel'

function parseProjectId(raw: string | undefined): number {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return 0
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) ? parsed : 0
}

type EntityOverlayState =
  | { opened: false }
  | { opened: true; mode: 'create'; entityId: null }
  | { opened: true; mode: 'edit'; entityId: number }

export function EditorPage() {
  const { id } = useParams()
  const projectId = parseProjectId(id)
  const queryClient = useQueryClient()

  const projectQuery = useProject(projectId)
  const eventsQuery = useProjectEvents(projectId)
  const entitiesQuery = useProjectEntities(projectId)

  const [selectedEventId, setSelectedEventId] = useState<number | null>(null)
  const [eventOverlayId, setEventOverlayId] = useState<number | null>(null)
  const [entityOverlay, setEntityOverlay] = useState<EntityOverlayState>({ opened: false })

  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data])
  const entities = useMemo(() => entitiesQuery.data ?? [], [entitiesQuery.data])

  const selectedEvent = useMemo(
    () => (selectedEventId !== null ? events.find((e) => e.id === selectedEventId) ?? null : null),
    [events, selectedEventId],
  )

  const overlayEvent = useMemo(
    () => (eventOverlayId !== null ? events.find((e) => e.id === eventOverlayId) ?? null : null),
    [events, eventOverlayId],
  )

  const overlayEntity = useMemo(
    () =>
      entityOverlay.opened && entityOverlay.mode === 'edit'
        ? entities.find((e) => e.id === entityOverlay.entityId) ?? null
        : null,
    [entities, entityOverlay],
  )

  const createEventMutation = useMutation({
    mutationFn: () =>
      createEvent({
        project_id: projectId,
        title: events.length === 0 ? 'Начало истории' : 'Новое событие',
        previous_event_id: selectedEvent ? selectedEvent.id : null,
      }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) })
      setSelectedEventId(created.id)
      setEventOverlayId(created.id)
    },
    onError: (err) => {
      notifications.show({
        title: 'Не удалось создать событие',
        message: err instanceof ApiError && typeof err.detail === 'string' ? err.detail : commonErrorMessage(err),
        color: 'red',
      })
    },
  })

  const linkEventMutation = useMutation({
    mutationFn: ({ childId, parentId }: { childId: number; parentId: number | null }) =>
      updateEvent(childId, { previous_event_id: parentId }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: ['events', 'state'] }),
        queryClient.invalidateQueries({ queryKey: ['entities'] }),
      ])
    },
    onError: (err) => {
      notifications.show({
        title: 'Не удалось изменить связь',
        message:
          err instanceof ApiError && err.status === 409
            ? 'Нельзя создать цикл в дереве событий'
            : commonErrorMessage(err),
        color: 'red',
      })
    },
  })

  const handleConnectEvents = useCallback(
    (parentId: number, childId: number) => {
      linkEventMutation.mutate({ childId, parentId })
    },
    [linkEventMutation],
  )

  const handleDisconnectEdge = useCallback(
    (childId: number) => {
      linkEventMutation.mutate({ childId, parentId: null })
    },
    [linkEventMutation],
  )

  const isNotFound =
    projectId === 0 || (projectQuery.isError && projectQuery.error instanceof ApiError && projectQuery.error.status === 404)

  const isLoading = projectQuery.isPending || eventsQuery.isPending || entitiesQuery.isPending
  const isError = projectQuery.isError || eventsQuery.isError || entitiesQuery.isError
  const isSaving = createEventMutation.isPending || linkEventMutation.isPending

  return (
    <Stack gap={0} h="100vh" style={{ overflow: 'hidden' }}>
      <AppHeader />

      {isNotFound ? (
        <Center flex={1} p="lg">
          <Stack align="center" gap="sm">
            <Text c="dimmed">Проект не найден</Text>
            <Button variant="default" component={Link} to="/projects">
              Мои проекты
            </Button>
          </Stack>
        </Center>
      ) : isLoading ? (
        <Center flex={1}>
          <Loader />
        </Center>
      ) : isError ? (
        <Center flex={1} p="lg">
          <Stack align="center" gap="sm">
            <Text c="dimmed">Не удалось загрузить проект</Text>
            <Button
              variant="default"
              onClick={() => {
                projectQuery.refetch()
                eventsQuery.refetch()
                entitiesQuery.refetch()
              }}
            >
              Повторить
            </Button>
          </Stack>
        </Center>
      ) : (
        <>
          <Group
            h="var(--sb-toolbar-height)"
            px="lg"
            gap="md"
            align="center"
            wrap="nowrap"
            bg="var(--sb-bg-app)"
            style={{ flexShrink: 0, borderBottom: '1px solid var(--sb-border-subtle)' }}
          >
            <Text component={Link} to="/projects" size="sm" c="dimmed" className="sb-nav-link" style={{ flexShrink: 0 }}>
              ← Мои проекты
            </Text>
            <Box w={1} h={20} bg="var(--mantine-color-default-border)" style={{ flexShrink: 0 }} />
            <Title order={3} lineClamp={1} style={{ minWidth: 0 }}>
              {projectQuery.data.title}
            </Title>
            <Box flex={1} />
            <Text size="xs" c="var(--sb-text-muted)" visibleFrom="sm">
              {isSaving ? 'Сохранение…' : 'Все изменения сохранены'}
            </Text>
            <Button
              size="sm"
              leftSection={<Plus size={18} />}
              loading={createEventMutation.isPending}
              onClick={() => createEventMutation.mutate()}
            >
              Новое событие
            </Button>
          </Group>

          <Group gap={0} flex={1} align="stretch" wrap="nowrap" style={{ minHeight: 0, overflow: 'hidden' }}>
            <EntitySidebar
              entities={entities}
              selectedEntityId={entityOverlay.opened && entityOverlay.mode === 'edit' ? entityOverlay.entityId : null}
              onCreateEntity={() => setEntityOverlay({ opened: true, mode: 'create', entityId: null })}
              onSelectEntity={(entityId) => setEntityOverlay({ opened: true, mode: 'edit', entityId })}
            />

            <StoryCanvas
              projectId={projectId}
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={setSelectedEventId}
              onOpenEventOverlay={setEventOverlayId}
              onCreateFirstEvent={() => createEventMutation.mutate()}
              onConnectEvents={handleConnectEvents}
              onDisconnectEdge={handleDisconnectEdge}
              creatingEvent={createEventMutation.isPending}
            />

            {selectedEvent && (
              <WorldStatePanel
                event={selectedEvent}
                onOpenEventEditor={setEventOverlayId}
                onOpenEntityEditor={(entityId) => setEntityOverlay({ opened: true, mode: 'edit', entityId })}
                onCreateEntity={() => setEntityOverlay({ opened: true, mode: 'create', entityId: null })}
              />
            )}
          </Group>

          <EventOverlayModal
            opened={overlayEvent !== null}
            projectId={projectId}
            event={overlayEvent}
            events={events}
            entities={entities}
            onClose={() => setEventOverlayId(null)}
            onOpenEntity={(entityId) => setEntityOverlay({ opened: true, mode: 'edit', entityId })}
            onDeleted={(deletedId) => {
              if (selectedEventId === deletedId) setSelectedEventId(null)
            }}
          />

          <EntityOverlayModal
            opened={entityOverlay.opened}
            mode={entityOverlay.opened ? entityOverlay.mode : 'create'}
            projectId={projectId}
            entity={overlayEntity}
            events={events}
            initialEventId={eventOverlayId ?? selectedEventId}
            onClose={() => setEntityOverlay({ opened: false })}
          />
        </>
      )}
    </Stack>
  )
}
