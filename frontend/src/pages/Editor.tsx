import { Box, Button, Center, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { Link, useParams } from 'react-router'

import { ApiError } from '../api/client'
import { useProject } from '../api/projects'
import { AppHeader } from '../components/AppHeader'

function parseProjectId(raw: string | undefined): number {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return 0
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) ? parsed : 0
}

export function EditorPage() {
  const { id } = useParams()
  const projectId = parseProjectId(id)
  const projectQuery = useProject(projectId)

  const isNotFound =
    projectId === 0 || (projectQuery.isError && projectQuery.error instanceof ApiError && projectQuery.error.status === 404)

  return (
    <Stack gap={0} mih="100vh">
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
      ) : projectQuery.isPending ? (
        <Center flex={1}>
          <Loader />
        </Center>
      ) : projectQuery.isError ? (
        <Center flex={1} p="lg">
          <Stack align="center" gap="sm">
            <Text c="dimmed">Не удалось загрузить проект</Text>
            <Button variant="default" onClick={() => projectQuery.refetch()}>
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
            style={{ flexShrink: 0, borderBottom: '1px solid var(--sb-border-subtle)' }}
          >
            <Text component={Link} to="/projects" size="sm" c="dimmed" className="sb-nav-link" style={{ flexShrink: 0 }}>
              ← Мои проекты
            </Text>
            <Box w={1} h={20} bg="var(--mantine-color-default-border)" style={{ flexShrink: 0 }} />
            <Title order={3} lineClamp={1} style={{ minWidth: 0 }}>
              {projectQuery.data.title}
            </Title>
          </Group>
          <Box className="dotted-canvas" flex={1} />
        </>
      )}
    </Stack>
  )
}
