import { Avatar, Box, Button, Group, Paper, ScrollArea, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import { MagnifyingGlass, Plus, UsersThree } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'

import type { Entity } from '../../api/types'
import { formatTraitCount } from './layout'

type Props = {
  entities: Entity[]
  selectedEntityId: number | null
  onCreateEntity: () => void
  onSelectEntity: (entityId: number) => void
}

export function EntitySidebar({ entities, selectedEntityId, onCreateEntity, onSelectEntity }: Props) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return entities
    return entities.filter((e) => e.name.toLowerCase().includes(query))
  }, [entities, search])

  return (
    <Stack
      w={264}
      h="100%"
      p="md"
      gap="sm"
      bg="var(--sb-bg-app)"
      style={{
        flexShrink: 0,
        borderRight: '1px solid var(--sb-border-subtle)',
      }}
    >
      <Group justify="space-between" align="center" h={32}>
        <Text size="lg" fw={500}>
          Сущности
        </Text>
        <Button variant="subtle" size="compact-sm" leftSection={<Plus size={16} />} onClick={onCreateEntity}>
          Создать
        </Button>
      </Group>

      {entities.length === 0 ? (
        <Paper
          radius="lg"
          p="md"
          style={{
            border: '1px dashed var(--mantine-color-default-border)',
            backgroundColor: 'transparent',
          }}
        >
          <Stack gap="sm" align="center" ta="center" py="xs">
            <UsersThree size={28} color="#8C857B" />
            <Stack gap={4}>
              <Text size="md" fw={500}>
                Сущностей пока нет
              </Text>
              <Text size="sm" c="dimmed">
                Персонажи, места и предметы вашей истории. У каждой - описание и трейты
              </Text>
            </Stack>
            <Button variant="default" leftSection={<Plus size={18} />} onClick={onCreateEntity}>
              Создать сущность
            </Button>
          </Stack>
        </Paper>
      ) : (
        <>
          <TextInput
            placeholder="Поиск"
            size="sm"
            leftSection={<MagnifyingGlass size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            styles={{ input: { backgroundColor: 'var(--mantine-color-white)' } }}
          />

          <ScrollArea flex={1} type="auto">
            <Stack gap={2}>
              {filtered.length === 0 ? (
                <Text size="sm" c="var(--sb-text-muted)" py="sm" ta="center">
                  Ничего не найдено
                </Text>
              ) : (
                filtered.map((entity) => {
                  const traitCount = Object.keys(entity.initial_traits ?? {}).length
                  const initial = entity.name.slice(0, 1).toUpperCase()
                  const active = entity.id === selectedEntityId
                  return (
                    <UnstyledButton
                      key={entity.id}
                      type="button"
                      className="sb-sidebar-entity-item"
                      data-active={active ? 'true' : undefined}
                      onClick={() => onSelectEntity(entity.id)}
                    >
                      <Group gap="sm" wrap="nowrap">
                        <Avatar
                          size={28}
                          radius="xl"
                          styles={{
                            placeholder: {
                              backgroundColor: active ? 'var(--mantine-color-white)' : 'var(--sb-bg-sunken)',
                              color: 'var(--mantine-color-dimmed)',
                              fontSize: '12px',
                              fontWeight: 500,
                            },
                          }}
                        >
                          {initial}
                        </Avatar>
                        <Box style={{ minWidth: 0, flex: 1 }}>
                          <Text size="md" fw={500} lineClamp={1}>
                            {entity.name}
                          </Text>
                          <Text size="xs" c="var(--sb-text-muted)">
                            {formatTraitCount(traitCount)}
                          </Text>
                        </Box>
                      </Group>
                    </UnstyledButton>
                  )
                })
              )}
            </Stack>
          </ScrollArea>
        </>
      )}
    </Stack>
  )
}
