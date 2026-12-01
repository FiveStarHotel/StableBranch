import { Box, Button, Center, Group, Loader, Paper, ScrollArea, Stack, Text, Title } from '@mantine/core'

import { useEventWorldState } from '../../api/events'
import type { StoryEvent } from '../../api/types'

type Props = {
  event: StoryEvent
  onOpenEventEditor: (eventId: number) => void
  onOpenEntityEditor: (entityId: number) => void
  onCreateEntity: () => void
}

export function WorldStatePanel({ event, onOpenEventEditor, onOpenEntityEditor, onCreateEntity }: Props) {
  const stateQuery = useEventWorldState(event.id)

  const chainLabel = stateQuery.data?.chain
    .map((item) => item.title?.trim() || 'Без названия')
    .join(' → ')

  return (
    <Box
      w={360}
      h="100%"
      bg="var(--mantine-color-white)"
      style={{
        flexShrink: 0,
        borderLeft: '1px solid var(--sb-border-subtle)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <ScrollArea flex={1} p="lg">
        <Stack gap="md">
          <Stack gap={2}>
            <Text size="xs" c="var(--sb-text-muted)">
              Состояние мира
            </Text>
            <Title order={2} lineClamp={2}>
              {event.title?.trim() || 'Без названия'}
            </Title>
          </Stack>

          <Stack gap="xs">
            {chainLabel && (
              <Text size="sm" c="dimmed">
                После события. Цепочка: {chainLabel}
              </Text>
            )}
            <Button variant="default" w="fit-content" onClick={() => onOpenEventEditor(event.id)}>
              Открыть редактор события
            </Button>
          </Stack>

          {stateQuery.isPending ? (
            <Center py="xl">
              <Loader size="sm" />
            </Center>
          ) : stateQuery.isError ? (
            <Stack gap="xs" py="md">
              <Text size="sm" c="dimmed">
                Не удалось рассчитать состояние мира
              </Text>
              <Button variant="default" size="xs" w="fit-content" onClick={() => stateQuery.refetch()}>
                Повторить
              </Button>
            </Stack>
          ) : stateQuery.data.entities.length === 0 ? (
            <Paper withBorder radius="lg" p="md">
              <Stack gap="xs">
                <Text size="sm" c="dimmed">
                  В проекте пока нет сущностей. Создайте персонажа, место или предмет, чтобы отслеживать их состояние.
                </Text>
                <Button variant="default" size="xs" w="fit-content" onClick={onCreateEntity}>
                  Создать сущность
                </Button>
              </Stack>
            </Paper>
          ) : (
            <Stack gap="sm">
              {stateQuery.data.entities.map((entity) => {
                const traitEntries = Object.entries(entity.traits)
                const changedSet = new Set(entity.changed_traits)
                const changedParts: string[] = [
                  ...entity.changed_traits,
                  ...entity.removed_traits.map((key) => `${key} (удалён)`),
                ]
                if (entity.description_appended) {
                  changedParts.push('описание')
                }

                return (
                  <Paper
                    key={entity.entity_id}
                    withBorder
                    radius="lg"
                    p="md"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onOpenEntityEditor(entity.entity_id)}
                  >
                    <Stack gap="xs">
                      <Text size="md" fw={500}>
                        {entity.name}
                      </Text>

                      {traitEntries.length > 0 && (
                        <Stack gap={4}>
                          {traitEntries.map(([key, value]) => {
                            const isChanged = changedSet.has(key)
                            return (
                              <Group key={key} gap="sm" align="center" wrap="nowrap">
                                <Text size="sm" c="dimmed" w={108} lineClamp={1} style={{ flexShrink: 0 }}>
                                  {key}
                                </Text>
                                <Box style={{ minWidth: 0 }}>
                                  {isChanged ? (
                                    <span className="sb-trait-pill">{String(value)}</span>
                                  ) : (
                                    <Text size="md" lineClamp={1}>
                                      {String(value)}
                                    </Text>
                                  )}
                                </Box>
                              </Group>
                            )
                          })}
                        </Stack>
                      )}

                      {entity.removed_traits.length > 0 && (
                        <Text size="xs" c="var(--sb-text-muted)">
                          Удалены трейты: {entity.removed_traits.join(', ')}
                        </Text>
                      )}

                      {entity.description && (
                        <Text size="sm" c="dimmed" lineClamp={4} style={{ whiteSpace: 'pre-line' }}>
                          {entity.description}
                        </Text>
                      )}

                      {entity.is_changed_in_event && (
                        <Text size="xs" c="var(--sb-text-muted)">
                          {changedParts.length > 0
                            ? `Изменено здесь: ${changedParts.join(', ')}`
                            : 'Упомянута в событии'}
                        </Text>
                      )}
                    </Stack>
                  </Paper>
                )
              })}
            </Stack>
          )}
        </Stack>
      </ScrollArea>
    </Box>
  )
}
