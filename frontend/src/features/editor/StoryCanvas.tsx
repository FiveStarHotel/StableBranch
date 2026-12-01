import { Box, Button, Center, Group, Paper, Stack, Text } from '@mantine/core'
import { Plus } from '@phosphor-icons/react'
import {
  Background,
  BackgroundVariant,
  type Connection,
  type Edge,
  MiniMap,
  type OnNodeDrag,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useViewport,
} from '@xyflow/react'
import { useCallback, useMemo, useState } from 'react'

import type { StoryEvent } from '../../api/types'
import { EventNode, type StoryEventNodeType } from './EventNode'
import {
  computeAutoLayout,
  getActiveEdgeIds,
  loadSavedPositions,
  type NodePos,
  savePositions,
} from './layout'

type Props = {
  projectId: number
  events: StoryEvent[]
  selectedEventId: number | null
  onSelectEvent: (eventId: number | null) => void
  onOpenEventOverlay: (eventId: number) => void
  onCreateFirstEvent: () => void
  onConnectEvents: (parentId: number, childId: number) => void
  onDisconnectEdge: (childId: number) => void
  creatingEvent?: boolean
}

const nodeTypes = { storyEvent: EventNode }

function ZoomControls({ onAutoLayout }: { onAutoLayout: () => void }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const { zoom } = useViewport()

  return (
    <Paper withBorder radius="md" px={4} h={32} shadow="md" style={{ display: 'flex', alignItems: 'center' }}>
      <Group gap={2} wrap="nowrap">
        <Button variant="subtle" color="gray" size="compact-xs" onClick={() => zoomOut({ duration: 150 })}>
          −
        </Button>
        <Button
          variant="subtle"
          color="gray"
          size="compact-xs"
          onClick={() => fitView({ padding: 0.2, duration: 200 })}
          style={{ minWidth: 52 }}
        >
          {Math.round(zoom * 100)} %
        </Button>
        <Button variant="subtle" color="gray" size="compact-xs" onClick={() => zoomIn({ duration: 150 })}>
          +
        </Button>
        <Box w={1} h={16} bg="var(--mantine-color-default-border)" mx={2} />
        <Button variant="subtle" color="gray" size="compact-xs" onClick={() => fitView({ padding: 0.25, duration: 200 })}>
          Вписать
        </Button>
        <Button variant="subtle" color="gray" size="compact-xs" onClick={onAutoLayout}>
          Выровнять
        </Button>
      </Group>
    </Paper>
  )
}

function StoryCanvasInner({
  projectId,
  events,
  selectedEventId,
  onSelectEvent,
  onOpenEventOverlay,
  onCreateFirstEvent,
  onConnectEvents,
  onDisconnectEdge,
  creatingEvent,
}: Props) {
  const { fitView } = useReactFlow()
  const [savedPositions, setSavedPositions] = useState<Record<number, NodePos>>(() =>
    loadSavedPositions(projectId),
  )

  const autoPositions = useMemo(() => computeAutoLayout(events), [events])

  // Определяем основное стартовое событие (первый корень, у которого нет родителя)
  const primaryStartId = useMemo(() => {
    const roots = events.filter((e) => e.previous_event_id === null)
    return roots.length > 0 ? roots[0].id : null
  }, [events])

  const nodes: StoryEventNodeType[] = useMemo(
    () =>
      events.map((ev) => {
        const pos = savedPositions[ev.id] ?? autoPositions[ev.id] ?? { x: 48, y: 48 }
        const isStart = ev.id === primaryStartId
        const isDraft = ev.previous_event_id === null && !isStart
        return {
          id: String(ev.id),
          type: 'storyEvent',
          position: pos,
          selected: ev.id === selectedEventId,
          deletable: false,
          data: {
            title: ev.title,
            contentText: ev.content_text,
            entityCount: ev.entity_events.length,
            isStart,
            isDraft,
          },
        }
      }),
    [events, savedPositions, autoPositions, primaryStartId, selectedEventId],
  )

  const activeEdges = useMemo(
    () => getActiveEdgeIds(selectedEventId, events),
    [selectedEventId, events],
  )

  const edges: Edge[] = useMemo(() => {
    const validIds = new Set(events.map((e) => e.id))
    return events
      .filter((ev) => ev.previous_event_id !== null && validIds.has(ev.previous_event_id))
      .map((ev) => {
        const edgeId = `e-${ev.previous_event_id}-${ev.id}`
        const isActive = activeEdges.has(edgeId)
        return {
          id: edgeId,
          source: String(ev.previous_event_id),
          target: String(ev.id),
          animated: false,
          style: {
            stroke: isActive ? '#2F6A5F' : '#A8A196',
            strokeWidth: isActive ? 2 : 1.5,
          },
        }
      })
  }, [events, activeEdges])

  const handleNodeDragStop: OnNodeDrag<StoryEventNodeType> = useCallback(
    (_event, node) => {
      const id = Number(node.id)
      if (!Number.isInteger(id)) return
      setSavedPositions((prev) => {
        const next = { ...prev, [id]: { x: node.position.x, y: node.position.y } }
        savePositions(projectId, next)
        return next
      })
    },
    [projectId],
  )

  const handleConnect = useCallback(
    (connection: Connection) => {
      const parentId = Number(connection.source)
      const childId = Number(connection.target)
      if (Number.isInteger(parentId) && Number.isInteger(childId) && parentId !== childId) {
        onConnectEvents(parentId, childId)
      }
    },
    [onConnectEvents],
  )

  const handleEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      for (const edge of deleted) {
        const childId = Number(edge.target)
        if (Number.isInteger(childId)) {
          onDisconnectEdge(childId)
        }
      }
    },
    [onDisconnectEdge],
  )

  const handleAutoLayout = useCallback(() => {
    const fresh = computeAutoLayout(events)
    setSavedPositions(fresh)
    savePositions(projectId, fresh)
    setTimeout(() => fitView({ padding: 0.25, duration: 250 }), 30)
  }, [events, projectId, fitView])

  if (events.length === 0) {
    return (
      <Center flex={1} className="dotted-canvas" p="lg">
        <Paper
          radius="lg"
          p="xl"
          maw={380}
          style={{
            border: '1px dashed var(--mantine-color-default-border)',
            backgroundColor: 'var(--mantine-color-white)',
          }}
        >
          <Stack gap="sm" align="center" ta="center">
            <Text size="md" fw={500}>
              В проекте пока нет событий
            </Text>
            <Text size="sm" c="dimmed">
              Создайте первое стартовое событие, а затем добавляйте ветви сюжета и привязывайте изменения сущностей.
            </Text>
            <Button leftSection={<Plus size={18} />} loading={creatingEvent} onClick={onCreateFirstEvent} mt="xs">
              Создать стартовое событие
            </Button>
          </Stack>
        </Paper>
      </Center>
    )
  }

  return (
    <Box flex={1} h="100%" className="sb-flow-wrapper" pos="relative">
      <ReactFlow
        className="light"
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_e, node) => onSelectEvent(Number(node.id))}
        onNodeDoubleClick={(_e, node) => onOpenEventOverlay(Number(node.id))}
        onPaneClick={() => onSelectEvent(null)}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onEdgesDelete={handleEdgesDelete}
        deleteKeyCode={['Backspace', 'Delete']}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.25}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.5}
          color="#D3CEC5"
          bgColor="#F2F0EB"
        />

        <Panel position="bottom-left">
          <ZoomControls onAutoLayout={handleAutoLayout} />
        </Panel>

        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => (node.selected ? '#2F6A5F' : '#ECE9E3')}
          maskColor="rgba(242, 240, 235, 0.7)"
          style={{ width: 160, height: 104 }}
        />
      </ReactFlow>
    </Box>
  )
}

export function StoryCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <StoryCanvasInner key={props.projectId} {...props} />
    </ReactFlowProvider>
  )
}
