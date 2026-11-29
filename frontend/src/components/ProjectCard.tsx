import { ActionIcon, Box, Group, Menu, Paper, Stack, Text, Title } from '@mantine/core'
import { ArrowRight, DotsThree, PencilSimple, Trash } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import type { Project } from '../api/types'

type Props = {
  project: Project
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU')
}

export function ProjectCard({ project, onEdit, onDelete }: Props) {
  const navigate = useNavigate()
  const [menuOpened, setMenuOpened] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [isTitleTruncated, setIsTitleTruncated] = useState(false)
  const description = project.description.trim()

  useEffect(() => {
    const el = titleRef.current
    if (!el) return

    const checkTruncation = () => {
      setIsTitleTruncated(el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
    }

    checkTruncation()
    const observer = new ResizeObserver(checkTruncation)
    observer.observe(el)
    return () => observer.disconnect()
  }, [project.title])

  return (
    <Paper component="article" withBorder radius="lg" className="sb-project-card">
      <Box h="var(--sb-project-preview-height)" className="dotted-canvas" style={{ flexShrink: 0 }} />
      <Stack gap={4} pt="sm" pr="xs" pb="md" pl="md" flex={1}>
        <Group gap={4} align="center" wrap="nowrap" mih={32}>
          <Title ref={titleRef} order={3} lineClamp={1} flex={1} style={{ minWidth: 0 }}>
            <Link
              to={`/projects/${project.id}`}
              className="sb-project-card-link"
              title={isTitleTruncated ? project.title : undefined}
            >
              {project.title}
            </Link>
          </Title>
          <Menu opened={menuOpened} onChange={setMenuOpened} position="bottom-end" width="var(--sb-menu-width)">
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                size={32}
                radius="md"
                c="dimmed"
                bg={menuOpened ? 'var(--sb-bg-sunken)' : undefined}
                className="sb-project-card-menu-trigger"
                aria-label={`Действия с проектом "${project.title}"`}
              >
                <DotsThree size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<ArrowRight size={18} />}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                Открыть
              </Menu.Item>
              <Menu.Item leftSection={<PencilSimple size={18} />} onClick={() => onEdit(project)}>
                Изменить
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item color="red" leftSection={<Trash size={18} />} onClick={() => onDelete(project)}>
                Удалить
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>

        <Text size="sm" lineClamp={2} mih={40} pr="xs" c={description ? 'dimmed' : 'var(--sb-text-muted)'}>
          {description || 'Без описания'}
        </Text>

        <Group gap="xs" pt="xs" pr="xs" mt="auto" justify="space-between" wrap="nowrap">
          <Text size="xs" c="var(--sb-text-muted)">
            Создан {formatDate(project.created_at)}
          </Text>
          <Text size="xs" c="var(--sb-text-muted)">
            Изменён {formatDate(project.updated_at)}
          </Text>
        </Group>
      </Stack>
    </Paper>
  )
}
