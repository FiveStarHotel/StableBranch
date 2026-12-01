import {
  ActionIcon,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { Plus, Trash, X } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import Markdown from 'react-markdown'

import { ApiError, commonErrorMessage } from '../../api/client'
import { createEntity, deleteEntity, projectEntitiesKey, updateEntity, useEntityTimeline } from '../../api/entities'
import { projectEventsKey } from '../../api/events'
import type { Entity, StoryEvent, TraitsMap } from '../../api/types'
import { FormAlert } from '../../components/FormAlert'
import { formatTraitCount } from './layout'

type Props = {
  opened: boolean
  mode: 'create' | 'edit'
  projectId: number
  entity: Entity | null
  events: StoryEvent[]
  initialEventId: number | null
  onClose: () => void
  onSaved?: (entity: Entity) => void
}

type TraitRow = {
  rowId: string
  key: string
  value: string
}

function toTraitRows(traits: TraitsMap | null | undefined): TraitRow[] {
  if (!traits) return []
  return Object.entries(traits).map(([key, value], idx) => ({
    rowId: `${idx}-${key}`,
    key,
    value: value === null || value === undefined ? '' : String(value),
  }))
}

function formatTimelineChanges(item: {
  entity_content_text: string | null
  entity_traits: TraitsMap | null
}): string {
  const parts: string[] = []
  if (item.entity_traits) {
    for (const [k, v] of Object.entries(item.entity_traits)) {
      parts.push(v === null ? `${k} (удалён)` : `${k} → ${String(v)}`)
    }
  }
  if (item.entity_content_text) {
    parts.push(`+ «${item.entity_content_text}»`)
  }
  return parts.length > 0 ? parts.join(', ') : 'Без изменений'
}

function EntityOverlayContent({
  mode,
  projectId,
  entity,
  events,
  initialEventId,
  onClose,
  onSaved,
}: Omit<Props, 'opened'>) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(mode === 'edit' && entity ? entity.name : '')
  const [description, setDescription] = useState(
    mode === 'edit' && entity ? (entity.initial_description ?? '') : '',
  )
  const [traits, setTraits] = useState<TraitRow[]>(() =>
    mode === 'edit' && entity ? toTraitRows(entity.initial_traits) : [],
  )
  const [previewEventId, setPreviewEventId] = useState<number | null>(initialEventId)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const timelineQuery = useEntityTimeline(mode === 'edit' && entity ? entity.id : null, previewEventId)

  const eventOptions = useMemo(
    () => [
      { value: 'none', label: 'Без события (базовое состояние)' },
      ...events.map((ev) => ({
        value: String(ev.id),
        label: ev.title?.trim() || `Событие #${ev.id}`,
      })),
    ],
    [events],
  )

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim()
      if (trimmedName.length < 3 || trimmedName.length > 128) {
        throw new Error('VALIDATION:Название сущности должно быть от 3 до 128 символов')
      }
      const trimmedDesc = description.trim()
      if (trimmedDesc.length > 7000) {
        throw new Error('VALIDATION:Описание не должно превышать 7000 символов')
      }

      const traitsMap: TraitsMap = {}
      for (const row of traits) {
        const k = row.key.trim()
        const v = row.value.trim()
        if (!k && !v) continue
        if (!k) {
          throw new Error('VALIDATION:Укажите ключ для каждого трейта')
        }
        if (k.length > 128) {
          throw new Error('VALIDATION:Ключ трейта не должен превышать 128 символов')
        }
        if (Object.prototype.hasOwnProperty.call(traitsMap, k)) {
          throw new Error(`VALIDATION:Дублирующийся ключ трейта «${k}»`)
        }
        traitsMap[k] = v
      }

      if (mode === 'create') {
        return createEntity({
          project_id: projectId,
          name: trimmedName,
          initial_description: trimmedDesc || null,
          initial_traits: Object.keys(traitsMap).length > 0 ? traitsMap : null,
        })
      }
      if (!entity) throw new Error('Entity is required for edit')
      return updateEntity(entity.id, {
        name: trimmedName,
        initial_description: trimmedDesc || null,
        initial_traits: traitsMap,
      })
    },
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectEntitiesKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: ['events', 'state'] }),
        queryClient.invalidateQueries({ queryKey: ['entities'] }),
      ])
      onSaved?.(saved)
      onClose()
    },
    onError: (err) => {
      if (err instanceof Error && err.message.startsWith('VALIDATION:')) {
        setValidationError(err.message.slice('VALIDATION:'.length))
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!entity) throw new Error('Entity is required')
      return deleteEntity(entity.id)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectEntitiesKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: ['events', 'state'] }),
        queryClient.invalidateQueries({ queryKey: ['entities'] }),
      ])
      notifications.show({ message: 'Сущность удалена', color: 'accent' })
      setConfirmDeleteOpen(false)
      onClose()
    },
    onError: (err) => {
      notifications.show({
        title: 'Не удалось удалить сущность',
        message: err instanceof ApiError && typeof err.detail === 'string' ? err.detail : commonErrorMessage(err),
        color: 'red',
      })
    },
  })

  const addTraitRow = () => {
    setTraits((prev) => [...prev, { rowId: `${Date.now()}-${Math.random()}`, key: '', value: '' }])
  }

  const updateTraitRow = (rowId: string, field: 'key' | 'value', val: string) => {
    setTraits((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, [field]: val } : r)))
  }

  const removeTraitRow = (rowId: string) => {
    setTraits((prev) => prev.filter((r) => r.rowId !== rowId))
  }

  const nonEmptyTraitCount = traits.filter((r) => r.key.trim() !== '').length
  const busy = saveMutation.isPending || deleteMutation.isPending

  return (
    <Stack gap={0} h="100%" style={{ maxHeight: '85vh' }}>
      {/* Шапка модалки */}
      <Group
        justify="space-between"
        align="center"
        px="lg"
        py="md"
        style={{ borderBottom: '1px solid var(--sb-border-subtle)', flexShrink: 0 }}
      >
        <Stack gap={2}>
          <Text size="xs" c="var(--sb-text-muted)">
            Сущность
          </Text>
          <Title order={2}>{mode === 'create' ? 'Новая сущность' : 'Редактор сущности'}</Title>
        </Stack>
        <ActionIcon variant="subtle" color="gray" size={32} radius="md" disabled={busy} onClick={onClose} aria-label="Закрыть">
          <X size={18} />
        </ActionIcon>
      </Group>

      {/* Тело */}
      <Group gap={0} align="stretch" flex={1} style={{ minHeight: 0, overflow: 'hidden' }} wrap="nowrap">
        <ScrollArea flex={1} p="lg">
          <Stack gap="md">
            <Text size="xs" c="var(--sb-text-muted)">
              Базовое состояние
            </Text>

            {validationError && <FormAlert>{validationError}</FormAlert>}
            {saveMutation.isError && !validationError && (
              <FormAlert>{commonErrorMessage(saveMutation.error)}</FormAlert>
            )}

            <TextInput
              label="Название"
              placeholder="Например, Арен"
              value={name}
              onChange={(e) => {
                setValidationError(null)
                setName(e.currentTarget.value)
              }}
              data-autofocus
            />

            <Box>
              <Group justify="space-between" align="center" mb="xs">
                <Text size="md" fw={500}>
                  Описание
                </Text>
                <Text size="xs" c="var(--sb-text-muted)">
                  Markdown
                </Text>
              </Group>
              <Textarea
                className="sb-story-textarea"
                placeholder="Кем или чем является сущность в начале истории…"
                minRows={4}
                autosize
                value={description}
                onChange={(e) => {
                  setValidationError(null)
                  setDescription(e.currentTarget.value)
                }}
              />
            </Box>

            <Stack gap="xs">
              <Group justify="space-between" align="center">
                <Text size="md" fw={500}>
                  Трейты
                </Text>
                <Text size="xs" c="var(--sb-text-muted)">
                  {formatTraitCount(nonEmptyTraitCount)}
                </Text>
              </Group>

              {traits.length > 0 && (
                <Group gap="xs">
                  <Text size="xs" c="var(--sb-text-muted)" w={156}>
                    Ключ
                  </Text>
                  <Text size="xs" c="var(--sb-text-muted)" flex={1}>
                    Значение
                  </Text>
                </Group>
              )}

              {traits.map((row) => (
                <Group key={row.rowId} gap="xs" align="center" wrap="nowrap">
                  <TextInput
                    placeholder="здоровье"
                    w={156}
                    value={row.key}
                    onChange={(e) => {
                      setValidationError(null)
                      updateTraitRow(row.rowId, 'key', e.currentTarget.value)
                    }}
                  />
                  <TextInput
                    placeholder="здоров"
                    flex={1}
                    value={row.value}
                    onChange={(e) => {
                      setValidationError(null)
                      updateTraitRow(row.rowId, 'value', e.currentTarget.value)
                    }}
                  />
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size={32}
                    radius="md"
                    onClick={() => removeTraitRow(row.rowId)}
                    aria-label="Удалить трейт"
                  >
                    <X size={16} />
                  </ActionIcon>
                </Group>
              ))}

              <Button variant="subtle" size="sm" leftSection={<Plus size={16} />} w="fit-content" onClick={addTraitRow}>
                Добавить трейт
              </Button>
            </Stack>
          </Stack>
        </ScrollArea>

        {mode === 'edit' && entity && (
          <Box
            w={380}
            bg="var(--sb-bg-app)"
            visibleFrom="md"
            style={{
              borderLeft: '1px solid var(--sb-border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
            }}
          >
            <ScrollArea flex={1} p="lg">
              <Stack gap="md">
                <Stack gap={6}>
                  <Text size="xs" c="var(--sb-text-muted)">
                    Показать на событии
                  </Text>
                  <Select
                    data={eventOptions}
                    value={previewEventId !== null ? String(previewEventId) : 'none'}
                    onChange={(val) => setPreviewEventId(val && val !== 'none' ? Number(val) : null)}
                    allowDeselect={false}
                    styles={{ input: { backgroundColor: 'var(--mantine-color-white)' } }}
                  />
                </Stack>

                <Text size="md" fw={500}>
                  {previewEventId !== null ? 'Состояние после события' : 'Базовое состояние'}
                </Text>

                {timelineQuery.isPending ? (
                  <Center py="md">
                    <Loader size="sm" />
                  </Center>
                ) : timelineQuery.isError ? (
                  <Text size="sm" c="dimmed">
                    Не удалось загрузить состояние
                  </Text>
                ) : (
                  <>
                    <Paper withBorder radius="lg" p="md">
                      <Stack gap="xs">
                        {Object.entries(timelineQuery.data.traits).length === 0 ? (
                          <Text size="sm" c="var(--sb-text-muted)">
                            Трейтов нет
                          </Text>
                        ) : (
                          Object.entries(timelineQuery.data.traits).map(([k, v]) => {
                            const changed = timelineQuery.data.changed_traits.includes(k)
                            return (
                              <Group key={k} gap="sm" align="center" wrap="nowrap">
                                <Text size="sm" c="dimmed" w={112} lineClamp={1} style={{ flexShrink: 0 }}>
                                  {k}
                                </Text>
                                <Box style={{ minWidth: 0 }}>
                                  {changed ? (
                                    <span className="sb-trait-pill">{String(v)}</span>
                                  ) : (
                                    <Text size="md" lineClamp={1}>
                                      {String(v)}
                                    </Text>
                                  )}
                                </Box>
                              </Group>
                            )
                          })
                        )}

                        {timelineQuery.data.description && (
                          <Box
                            pt="xs"
                            className="sb-story-text sb-story-markdown"
                            style={{ borderTop: '1px solid var(--sb-border-subtle)' }}
                          >
                            <Markdown>{timelineQuery.data.description}</Markdown>
                          </Box>
                        )}
                      </Stack>
                    </Paper>

                    <Text size="md" fw={500}>
                      Лента изменений
                    </Text>

                    {timelineQuery.data.timeline.length === 0 ? (
                      <Text size="sm" c="var(--sb-text-muted)">
                        Изменений в событиях пока нет
                      </Text>
                    ) : (
                      <Stack gap={4}>
                        {timelineQuery.data.timeline.map((item) => {
                          const isCurrent = item.event_id === previewEventId
                          return (
                            <Box
                              key={item.event_id}
                              px="sm"
                              py="xs"
                              style={{
                                borderRadius: 'var(--mantine-radius-md)',
                                backgroundColor: isCurrent ? 'var(--mantine-color-accent-0)' : 'transparent',
                              }}
                            >
                              <Group gap="xs" align="flex-start" wrap="nowrap">
                                <Box
                                  mt={7}
                                  w={6}
                                  h={6}
                                  style={{
                                    borderRadius: '999px',
                                    flexShrink: 0,
                                    backgroundColor: isCurrent
                                      ? 'var(--mantine-color-accent-6)'
                                      : 'var(--sb-text-muted)',
                                  }}
                                />
                                <Stack gap={2} style={{ minWidth: 0 }}>
                                  <Text size="md" fw={500}>
                                    {item.event_title?.trim() || `Событие #${item.event_id}`}
                                  </Text>
                                  <Text size="sm" c={item.has_changes ? 'dimmed' : 'var(--sb-text-muted)'}>
                                    {formatTimelineChanges(item)}
                                  </Text>
                                </Stack>
                              </Group>
                            </Box>
                          )
                        })}
                      </Stack>
                    )}
                  </>
                )}
              </Stack>
            </ScrollArea>
          </Box>
        )}
      </Group>

      {/* Футер */}
      <Group
        justify="space-between"
        align="center"
        px="lg"
        py="md"
        style={{ borderTop: '1px solid var(--sb-border-subtle)', flexShrink: 0 }}
      >
        <Box>
          {mode === 'edit' && entity && (
            <Button
              variant="subtle"
              color="red"
              leftSection={<Trash size={18} />}
              disabled={busy}
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Удалить сущность
            </Button>
          )}
        </Box>
        <Group gap="xs">
          <Button variant="default" disabled={busy} onClick={onClose}>
            Отмена
          </Button>
          <Button
            loading={saveMutation.isPending}
            disabled={deleteMutation.isPending}
            onClick={() => {
              setValidationError(null)
              saveMutation.reset()
              saveMutation.mutate()
            }}
          >
            Сохранить
          </Button>
        </Group>
      </Group>

      <Modal
        opened={confirmDeleteOpen}
        onClose={() => !deleteMutation.isPending && setConfirmDeleteOpen(false)}
        title="Удалить сущность"
        centered
        size="var(--sb-dialog-width)"
      >
        <Stack gap="lg">
          <Text size="md">
            Сущность &quot;{entity?.name}&quot; и все её изменения в событиях будут удалены без возможности
            восстановления.
          </Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" disabled={deleteMutation.isPending} onClick={() => setConfirmDeleteOpen(false)}>
              Отмена
            </Button>
            <Button color="red" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate()}>
              Удалить
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  )
}

export function EntityOverlayModal({ opened, ...rest }: Props) {
  const [prevKey, setPrevKey] = useState('')
  const [session, setSession] = useState(0)
  const currKey = opened ? `${rest.mode}-${rest.entity?.id ?? 'new'}` : ''

  if (currKey && currKey !== prevKey) {
    setPrevKey(currKey)
    setSession((s) => s + 1)
  } else if (!opened && prevKey) {
    setPrevKey('')
  }

  return (
    <Modal
      opened={opened}
      onClose={rest.onClose}
      withCloseButton={false}
      size={rest.mode === 'edit' ? 1040 : 620}
      centered
      padding={0}
      styles={{ body: { padding: 0 } }}
    >
      {opened && <EntityOverlayContent key={session} {...rest} />}
    </Modal>
  )
}
