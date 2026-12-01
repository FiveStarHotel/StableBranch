import {
  ActionIcon,
  Avatar,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { CaretRight, Plus, TextT, Trash, User, X } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { ApiError, commonErrorMessage } from '../../api/client'
import {
  attachEntityToEvent,
  deleteEvent,
  detachEntityFromEvent,
  eventWorldStateKey,
  projectEventsKey,
  updateEvent,
  updateEventEntity,
} from '../../api/events'
import type { Entity, EntityEvent, StoryEvent, TraitsMap } from '../../api/types'
import { FormAlert } from '../../components/FormAlert'
import { formatRussianCount, getDescendantEventIds } from './layout'

type Props = {
  opened: boolean
  projectId: number
  event: StoryEvent | null
  events: StoryEvent[]
  entities: Entity[]
  onClose: () => void
  onOpenEntity: (entityId: number) => void
  onDeleted: (eventId: number) => void
}

type TraitDraft = {
  rowId: string
  key: string
  value: string
  removed: boolean
}

type EntityBlockDraft = {
  draftId: string
  entityId: number
  contentText: string
  traits: TraitDraft[]
}

function toBlockDrafts(entityEvents: EntityEvent[]): EntityBlockDraft[] {
  return entityEvents.map((ee) => ({
    draftId: `ee-${ee.entity_id}`,
    entityId: ee.entity_id,
    contentText: ee.entity_content_text ?? '',
    traits: Object.entries(ee.entity_traits ?? {}).map(([key, val], idx) => ({
      rowId: `${ee.entity_id}-${idx}-${key}`,
      key,
      value: val === null || val === undefined ? '' : String(val),
      removed: val === null,
    })),
  }))
}

function serializeTraits(traits: TraitDraft[]): TraitsMap {
  const out: TraitsMap = {}
  for (const row of traits) {
    const k = row.key.trim()
    const v = row.value.trim()
    if (!k && !v && !row.removed) continue
    if (!k) {
      throw new Error('VALIDATION:Укажите ключ для каждого трейта')
    }
    if (k.length > 128) {
      throw new Error('VALIDATION:Ключ трейта не должен превышать 128 символов')
    }
    if (Object.prototype.hasOwnProperty.call(out, k)) {
      throw new Error(`VALIDATION:Дублирующийся ключ трейта «${k}»`)
    }
    out[k] = row.removed ? null : v
  }
  return out
}

function EventOverlayContent({
  projectId,
  event,
  events,
  entities,
  onClose,
  onOpenEntity,
  onDeleted,
}: Omit<Props, 'opened'> & { event: StoryEvent }) {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState(event.title ?? '')
  const [contentText, setContentText] = useState(event.content_text ?? '')
  const [previousEventId, setPreviousEventId] = useState<string>(
    event.previous_event_id !== null ? String(event.previous_event_id) : 'none',
  )
  const [blocks, setBlocks] = useState<EntityBlockDraft[]>(() => toBlockDrafts(event.entity_events))
  const [validationError, setValidationError] = useState<string | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const entityById = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities])

  const parentOptions = useMemo(() => {
    const descendants = getDescendantEventIds(event.id, events)
    const validParents = events.filter((ev) => ev.id !== event.id && !descendants.has(ev.id))
    return [
      { value: 'none', label: 'Без родителя (корень / черновик)' },
      ...validParents.map((ev) => ({
        value: String(ev.id),
        label: ev.title?.trim() || `Событие #${ev.id}`,
      })),
    ]
  }, [event.id, events])

  const parentEvent = useMemo(
    () => (event.previous_event_id !== null ? events.find((e) => e.id === event.previous_event_id) ?? null : null),
    [event.previous_event_id, events],
  )

  const childEvents = useMemo(
    () => events.filter((e) => e.previous_event_id === event.id),
    [events, event.id],
  )

  const attachedEntityIds = useMemo(() => new Set(blocks.map((b) => b.entityId)), [blocks])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedTitle = title.trim()
      if (trimmedTitle.length > 128) {
        throw new Error('VALIDATION:Название события не должно превышать 128 символов')
      }
      const trimmedContent = contentText.trim()
      if (trimmedContent.length > 10000) {
        throw new Error('VALIDATION:Текст события не должен превышать 10000 символов')
      }

      const nextParentId = previousEventId === 'none' ? null : Number(previousEventId)
      const seenEntityIds = new Set<number>()
      const preparedBlocks: Array<{
        entityId: number
        contentText: string | null
        traits: TraitsMap | null
      }> = []

      for (const block of blocks) {
        if (!entityById.has(block.entityId)) continue
        if (seenEntityIds.has(block.entityId)) {
          throw new Error('VALIDATION:Одна сущность не может быть добавлена дважды в одно событие')
        }
        seenEntityIds.add(block.entityId)
        const blockText = block.contentText.trim()
        if (blockText.length > 7000) {
          throw new Error('VALIDATION:Дополнение к описанию сущности не должно превышать 7000 символов')
        }
        const traitsMap = serializeTraits(block.traits)
        preparedBlocks.push({
          entityId: block.entityId,
          contentText: blockText || null,
          traits: Object.keys(traitsMap).length > 0 ? traitsMap : null,
        })
      }

      // 1. Обновляем поля самого события
      const eventChanged =
        (trimmedTitle || null) !== (event.title ?? null) ||
        (trimmedContent || null) !== (event.content_text ?? null) ||
        nextParentId !== event.previous_event_id

      if (eventChanged) {
        await updateEvent(event.id, {
          title: trimmedTitle || null,
          content_text: trimmedContent || null,
          previous_event_id: nextParentId,
        })
      }

      // 2. Синхронизируем EntityEvent-привязки
      const originalMap = new Map(event.entity_events.map((ee) => [ee.entity_id, ee]))

      for (const orig of event.entity_events) {
        if (!seenEntityIds.has(orig.entity_id)) {
          await detachEntityFromEvent(event.id, orig.entity_id)
        }
      }

      for (const block of preparedBlocks) {
        const orig = originalMap.get(block.entityId)
        if (!orig) {
          await attachEntityToEvent(event.id, {
            entity_id: block.entityId,
            entity_content_text: block.contentText,
            entity_traits: block.traits,
          })
        } else {
          const origTraits = JSON.stringify(orig.entity_traits ?? null)
          const nextTraits = JSON.stringify(block.traits)
          const origText = orig.entity_content_text ?? null
          if (origText !== block.contentText || origTraits !== nextTraits) {
            await updateEventEntity(event.id, block.entityId, {
              entity_content_text: block.contentText,
              entity_traits: block.traits,
            })
          }
        }
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: eventWorldStateKey(event.id) }),
        queryClient.invalidateQueries({ queryKey: ['events', 'state'] }),
        queryClient.invalidateQueries({ queryKey: ['entities'] }),
      ])
      onClose()
    },
    onError: (err) => {
      if (err instanceof Error && err.message.startsWith('VALIDATION:')) {
        setValidationError(err.message.slice('VALIDATION:'.length))
        return
      }
      if (err instanceof ApiError && err.status === 409) {
        setValidationError(typeof err.detail === 'string' ? err.detail : 'Конфликт при сохранении')
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectEventsKey(projectId) }),
        queryClient.invalidateQueries({ queryKey: ['events', 'state'] }),
        queryClient.invalidateQueries({ queryKey: ['entities'] }),
      ])
      notifications.show({ message: 'Событие удалено', color: 'accent' })
      setConfirmDeleteOpen(false)
      onDeleted(event.id)
      onClose()
    },
    onError: (err) => {
      notifications.show({
        title: 'Не удалось удалить событие',
        message: err instanceof ApiError && typeof err.detail === 'string' ? err.detail : commonErrorMessage(err),
        color: 'red',
      })
    },
  })

  const addEntityBlock = () => {
    const firstAvailable = entities.find((e) => !attachedEntityIds.has(e.id))
    if (!firstAvailable) return
    setBlocks((prev) => [
      ...prev,
      {
        draftId: `new-${Date.now()}-${Math.random()}`,
        entityId: firstAvailable.id,
        contentText: '',
        traits: [],
      },
    ])
  }

  const removeEntityBlock = (draftId: string) => {
    setBlocks((prev) => prev.filter((b) => b.draftId !== draftId))
  }

  const changeBlockEntity = (draftId: string, newEntityId: number) => {
    setBlocks((prev) => prev.map((b) => (b.draftId === draftId ? { ...b, entityId: newEntityId } : b)))
  }

  const changeBlockText = (draftId: string, text: string) => {
    setBlocks((prev) => prev.map((b) => (b.draftId === draftId ? { ...b, contentText: text } : b)))
  }

  const addTraitToBlock = (draftId: string) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.draftId === draftId
          ? {
              ...b,
              traits: [
                ...b.traits,
                { rowId: `${Date.now()}-${Math.random()}`, key: '', value: '', removed: false },
              ],
            }
          : b,
      ),
    )
  }

  const updateBlockTrait = (
    draftId: string,
    rowId: string,
    patch: Partial<Pick<TraitDraft, 'key' | 'value' | 'removed'>>,
  ) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.draftId === draftId
          ? { ...b, traits: b.traits.map((t) => (t.rowId === rowId ? { ...t, ...patch } : t)) }
          : b,
      ),
    )
  }

  const removeBlockTrait = (draftId: string, rowId: string) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.draftId === draftId ? { ...b, traits: b.traits.filter((t) => t.rowId !== rowId) } : b,
      ),
    )
  }

  const busy = saveMutation.isPending || deleteMutation.isPending
  const canAddEntity = entities.some((e) => !attachedEntityIds.has(e.id))

  return (
    <Stack gap={0} h="100%" style={{ maxHeight: '88vh' }}>
      {/* Шапка */}
      <Group
        justify="space-between"
        align="center"
        px="lg"
        py="md"
        style={{ borderBottom: '1px solid var(--sb-border-subtle)', flexShrink: 0 }}
      >
        <Stack gap={2}>
          <Text size="xs" c="var(--sb-text-muted)">
            Событие
          </Text>
          <Title order={2}>Редактор события</Title>
        </Stack>
        <ActionIcon variant="subtle" color="gray" size={32} radius="md" disabled={busy} onClick={onClose} aria-label="Закрыть">
          <X size={18} />
        </ActionIcon>
      </Group>

      {/* Тело */}
      <Group gap={0} align="stretch" flex={1} style={{ minHeight: 0, overflow: 'hidden' }} wrap="nowrap">
        <ScrollArea flex={1} p="lg">
          <Stack gap="md">
            {validationError && <FormAlert>{validationError}</FormAlert>}
            {saveMutation.isError && !validationError && (
              <FormAlert>{commonErrorMessage(saveMutation.error)}</FormAlert>
            )}

            <Group grow align="flex-start">
              <TextInput
                label="Название"
                placeholder="Например, Битва у моста"
                value={title}
                onChange={(e) => {
                  setValidationError(null)
                  setTitle(e.currentTarget.value)
                }}
                data-autofocus
              />
              <Select
                label="Родительское событие"
                data={parentOptions}
                value={previousEventId}
                onChange={(val) => setPreviousEventId(val ?? 'none')}
                allowDeselect={false}
              />
            </Group>

            {/* Текстовый блок события */}
            <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
              <Group
                px="sm"
                h={40}
                gap="xs"
                bg="var(--sb-bg-app)"
                style={{ borderBottom: '1px solid var(--sb-border-subtle)' }}
              >
                <TextT size={18} color="#67615A" />
                <Text size="sm" fw={500}>
                  Текст события
                </Text>
                <Box flex={1} />
                <Text size="xs" c="var(--sb-text-muted)">
                  Markdown
                </Text>
              </Group>
              <Box p="md">
                <Textarea
                  className="sb-story-textarea"
                  placeholder="Опишите, что происходит в этой сцене…"
                  minRows={3}
                  autosize
                  value={contentText}
                  onChange={(e) => {
                    setValidationError(null)
                    setContentText(e.currentTarget.value)
                  }}
                />
              </Box>
            </Paper>

            {/* Блоки изменений сущностей */}
            <Group justify="space-between" align="center" pt="xs">
              <Text size="md" fw={500}>
                Изменения сущностей
              </Text>
              <Text size="xs" c="var(--sb-text-muted)">
                {formatRussianCount(blocks.length, 'сущность', 'сущности', 'сущностей')}
              </Text>
            </Group>

            {blocks.map((block) => {
              const targetEntity = entityById.get(block.entityId)
              const selectOptions = entities
                .filter((e) => e.id === block.entityId || !attachedEntityIds.has(e.id))
                .map((e) => ({ value: String(e.id), label: e.name }))

              return (
                <Paper key={block.draftId} withBorder radius="lg" style={{ overflow: 'hidden' }}>
                  <Group
                    px="sm"
                    h={40}
                    gap="xs"
                    bg="var(--sb-bg-app)"
                    style={{ borderBottom: '1px solid var(--sb-border-subtle)' }}
                  >
                    <User size={18} color="#67615A" />
                    <Text size="sm" fw={500} flex={1}>
                      Изменения: {targetEntity?.name ?? `#${block.entityId}`}
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      size={28}
                      radius="md"
                      onClick={() => removeEntityBlock(block.draftId)}
                      aria-label="Убрать сущность из события"
                    >
                      <X size={16} />
                    </ActionIcon>
                  </Group>

                  <Box p="md">
                    <Group align="flex-start" gap="md" wrap="wrap">
                      <Stack gap="xs" flex={1} miw={240}>
                        <Select
                          label="Сущность"
                          data={selectOptions}
                          value={String(block.entityId)}
                          onChange={(val) => val && changeBlockEntity(block.draftId, Number(val))}
                          allowDeselect={false}
                        />

                        <Text size="md" fw={500} pt={4}>
                          Установить трейты
                        </Text>

                        {block.traits.map((trait) => (
                          <Group key={trait.rowId} gap="xs" align="center" wrap="nowrap">
                            <TextInput
                              placeholder="ключ"
                              w={132}
                              value={trait.key}
                              onChange={(e) => {
                                setValidationError(null)
                                updateBlockTrait(block.draftId, trait.rowId, { key: e.currentTarget.value })
                              }}
                            />
                            <TextInput
                              placeholder={trait.removed ? 'будет удалён' : 'значение'}
                              flex={1}
                              disabled={trait.removed}
                              value={trait.removed ? '' : trait.value}
                              onChange={(e) => {
                                setValidationError(null)
                                updateBlockTrait(block.draftId, trait.rowId, { value: e.currentTarget.value })
                              }}
                            />
                            <Checkbox
                              size="xs"
                              label="Удалить"
                              checked={trait.removed}
                              onChange={(e) =>
                                updateBlockTrait(block.draftId, trait.rowId, { removed: e.currentTarget.checked })
                              }
                            />
                            <ActionIcon
                              variant="subtle"
                              color="gray"
                              size={32}
                              radius="md"
                              onClick={() => removeBlockTrait(block.draftId, trait.rowId)}
                              aria-label="Удалить строку трейта"
                            >
                              <X size={16} />
                            </ActionIcon>
                          </Group>
                        ))}

                        <Button
                          variant="subtle"
                          size="xs"
                          leftSection={<Plus size={16} />}
                          w="fit-content"
                          onClick={() => addTraitToBlock(block.draftId)}
                        >
                          Трейт
                        </Button>
                      </Stack>

                      <Box w={{ base: '100%', sm: 240 }}>
                        <Textarea
                          label="Дописать к описанию"
                          placeholder="Что добавляется к биографии сущности…"
                          minRows={4}
                          autosize
                          value={block.contentText}
                          onChange={(e) => {
                            setValidationError(null)
                            changeBlockText(block.draftId, e.currentTarget.value)
                          }}
                        />
                      </Box>
                    </Group>
                  </Box>
                </Paper>
              )
            })}

            {entities.length === 0 ? (
              <Text size="sm" c="var(--sb-text-muted)">
                В проекте ещё нет сущностей. Создайте сущность в левом сайдбаре, чтобы привязать её к событию.
              </Text>
            ) : (
              <Button
                variant="default"
                leftSection={<Plus size={18} />}
                w="fit-content"
                disabled={!canAddEntity}
                onClick={addEntityBlock}
              >
                Изменение сущности
              </Button>
            )}
          </Stack>
        </ScrollArea>

        {/* Правая сводка */}
        <Box
          w={300}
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
              <Text size="md" fw={500}>
                Сводка
              </Text>

              <Stack gap={2}>
                <Text size="xs" c="var(--sb-text-muted)">
                  Родитель
                </Text>
                <Text size="md" c={parentEvent ? 'var(--mantine-color-text)' : 'var(--sb-text-muted)'}>
                  {parentEvent ? parentEvent.title?.trim() || `Событие #${parentEvent.id}` : 'Нет'}
                </Text>
              </Stack>

              <Stack gap={2}>
                <Text size="xs" c="var(--sb-text-muted)">
                  Дочерние события
                </Text>
                <Text size="md" c={childEvents.length > 0 ? 'var(--mantine-color-text)' : 'var(--sb-text-muted)'}>
                  {childEvents.length > 0
                    ? childEvents.map((c) => c.title?.trim() || `Событие #${c.id}`).join(', ')
                    : 'Нет'}
                </Text>
              </Stack>

              <Divider color="var(--sb-border-subtle)" />

              <Text size="md" fw={500}>
                Участвующие сущности
              </Text>

              {blocks.length === 0 ? (
                <Text size="sm" c="var(--sb-text-muted)">
                  Пока ни одна сущность не привязана
                </Text>
              ) : (
                <Stack gap={4}>
                  {blocks.map((block) => {
                    const ent = entityById.get(block.entityId)
                    if (!ent) return null
                    const changedCount = block.traits.filter((t) => t.key.trim() !== '').length
                    return (
                      <UnstyledButton
                        key={block.draftId}
                        type="button"
                        className="sb-sidebar-entity-item"
                        onClick={() => onOpenEntity(ent.id)}
                      >
                        <Group gap="sm" wrap="nowrap">
                          <Avatar
                            size={28}
                            radius="xl"
                            styles={{
                              placeholder: {
                                backgroundColor: 'var(--sb-bg-sunken)',
                                color: 'var(--mantine-color-dimmed)',
                                fontSize: '12px',
                                fontWeight: 500,
                              },
                            }}
                          >
                            {ent.name.slice(0, 1).toUpperCase()}
                          </Avatar>
                          <Box flex={1} style={{ minWidth: 0 }}>
                            <Text size="md" fw={500} lineClamp={1}>
                              {ent.name}
                            </Text>
                            <Text size="xs" c="var(--sb-text-muted)">
                              {changedCount > 0
                                ? `${formatRussianCount(changedCount, 'трейт', 'трейта', 'трейтов')} изменено`
                                : block.contentText.trim()
                                  ? 'Дополнено описание'
                                  : 'Без изменений'}
                            </Text>
                          </Box>
                          <CaretRight size={16} color="#8C857B" />
                        </Group>
                      </UnstyledButton>
                    )
                  })}
                </Stack>
              )}

              <Text size="sm" c="var(--sb-text-muted)">
                Список строится из блоков изменений. Клик по сущности открывает её редактор
              </Text>
            </Stack>
          </ScrollArea>
        </Box>
      </Group>

      {/* Футер */}
      <Group
        justify="space-between"
        align="center"
        px="lg"
        py="md"
        style={{ borderTop: '1px solid var(--sb-border-subtle)', flexShrink: 0 }}
      >
        <Button
          variant="subtle"
          color="red"
          leftSection={<Trash size={18} />}
          disabled={busy}
          onClick={() => setConfirmDeleteOpen(true)}
        >
          Удалить событие
        </Button>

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
        title="Удалить событие"
        centered
        size="var(--sb-dialog-width)"
      >
        <Stack gap="lg">
          <Text size="md">
            Событие &quot;{event.title?.trim() || `Событие #${event.id}`}&quot; будет удалено. Дочерние события
            останутся на полотне без родителя.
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

export function EventOverlayModal({ opened, event, ...rest }: Props) {
  const [prevKey, setPrevKey] = useState('')
  const [session, setSession] = useState(0)
  const currKey = opened && event ? `event-${event.id}` : ''

  if (currKey && currKey !== prevKey) {
    setPrevKey(currKey)
    setSession((s) => s + 1)
  } else if (!opened && prevKey) {
    setPrevKey('')
  }

  return (
    <Modal
      opened={opened && event !== null}
      onClose={rest.onClose}
      withCloseButton={false}
      size={1040}
      centered
      padding={0}
      styles={{ body: { padding: 0 } }}
    >
      {opened && event && <EventOverlayContent key={session} event={event} {...rest} />}
    </Modal>
  )
}
