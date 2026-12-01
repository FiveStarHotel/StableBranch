import { Box, Paper, Stack, Text } from '@mantine/core'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type EventNodeData = {
  title: string | null
  contentText: string | null
  entityCount: number
  isStart: boolean
  isDraft: boolean
}

export type StoryEventNodeType = Node<EventNodeData, 'storyEvent'>

export function EventNode({ data, selected }: NodeProps<StoryEventNodeType>) {
  const title = data.title?.trim() || 'Без названия'
  const snippet = data.contentText?.trim()

  return (
    <Paper
      radius="lg"
      px="md"
      py="sm"
      w={212}
      style={{
        backgroundColor: data.isDraft ? 'var(--sb-bg-app)' : 'var(--mantine-color-white)',
        border: selected
          ? '2px solid var(--mantine-color-accent-6)'
          : data.isDraft
            ? '1px dashed var(--mantine-color-default-border)'
            : '1px solid var(--mantine-color-default-border)',
        boxShadow: selected ? '0 6px 20px rgba(47, 106, 95, 0.14)' : '0 2px 8px rgba(41, 38, 36, 0.04)',
        cursor: 'pointer',
        transition: 'border-color var(--sb-transition), box-shadow var(--sb-transition)',
      }}
    >
      <Handle type="target" position={Position.Left} />

      <Stack gap={4}>
        {data.isStart && (
          <Box
            px={8}
            py={2}
            w="fit-content"
            style={{ backgroundColor: 'var(--sb-bg-sunken)', borderRadius: '4px' }}
          >
            <Text size="xs" fw={500} c="dimmed">
              Старт
            </Text>
          </Box>
        )}

        <Text size="md" fw={500} c={data.title?.trim() ? 'var(--mantine-color-text)' : 'var(--sb-text-muted)'} lineClamp={1}>
          {title}
        </Text>

        <Text size="sm" c={snippet ? 'dimmed' : 'var(--sb-text-muted)'} lineClamp={2} style={{ minHeight: 20 }}>
          {snippet || 'Двойной клик для редактирования…'}
        </Text>

        <Text size="xs" c="var(--sb-text-muted)" pt={4}>
          Сущности: {data.entityCount}
        </Text>
      </Stack>

      <Handle type="source" position={Position.Right} />
    </Paper>
  )
}
