import { Box, Button, Center, Group, Loader, Modal, SimpleGrid, Stack, Text, Title, UnstyledButton } from '@mantine/core'
import { Plus, X } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { ApiError, commonErrorMessage } from '../api/client'
import { deleteProject, projectKey, projectsKey, useProjects } from '../api/projects'
import type { Project } from '../api/types'
import { AppHeader } from '../components/AppHeader'
import { FormAlert } from '../components/FormAlert'
import { ProjectCard } from '../components/ProjectCard'
import { ProjectDialog } from '../components/ProjectDialog'

type DialogState = {
  opened: boolean
  mode: 'create' | 'edit'
  project: Project | null
}

type DeleteModalState = {
  opened: boolean
  project: Project | null
}

function formatProjectCount(count: number): string {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) return `${count} проектов`
  if (mod10 === 1) return `${count} проект`
  if (mod10 >= 2 && mod10 <= 4) return `${count} проекта`
  return `${count} проектов`
}

function deleteErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 404) return 'Проект не найден'
  return commonErrorMessage(error)
}

export function ProjectsPage() {
  const queryClient = useQueryClient()
  const projectsQuery = useProjects()
  const [dialog, setDialog] = useState<DialogState>({ opened: false, mode: 'create', project: null })
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({ opened: false, project: null })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteProject(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: projectsKey })
      queryClient.removeQueries({ queryKey: projectKey(id) })
      setDeleteModal((current) => ({ ...current, opened: false }))
    },
  })

  const openCreateDialog = () => setDialog({ opened: true, mode: 'create', project: null })
  const openEditDialog = (project: Project) => setDialog({ opened: true, mode: 'edit', project })
  const closeDialog = () => setDialog((current) => ({ ...current, opened: false }))

  const openDeleteModal = (project: Project) => {
    deleteMutation.reset()
    setDeleteModal({ opened: true, project })
  }

  const closeDeleteModal = () => {
    if (!deleteMutation.isPending) setDeleteModal((current) => ({ ...current, opened: false }))
  }

  return (
    <Stack gap={0} mih="100vh">
      <AppHeader />

      <Box component="main" flex={1} py="var(--sb-projects-pad-y)" px="lg">
        <Box mx="auto" w="100%" maw="var(--sb-projects-max-width)">
          <Stack gap="xl">
            <Group justify="space-between" align="center" wrap="wrap" gap="md">
              <Stack gap={4}>
                <Title order={1}>Мои проекты</Title>
                {projectsQuery.data !== undefined && (
                  <Text size="sm" c="var(--sb-text-muted)">
                    {formatProjectCount(projectsQuery.data.length)}
                  </Text>
                )}
              </Stack>
              <Button leftSection={<Plus size={18} />} onClick={openCreateDialog}>
                Новый проект
              </Button>
            </Group>

            {projectsQuery.isPending && (
              <Center mih="var(--sb-project-tile-height)">
                <Loader />
              </Center>
            )}

            {projectsQuery.isError && (
              <Center mih="var(--sb-project-tile-height)">
                <Stack align="center" gap="sm">
                  <Text c="dimmed">Не удалось загрузить проекты</Text>
                  <Button variant="default" onClick={() => projectsQuery.refetch()}>
                    Повторить
                  </Button>
                </Stack>
              </Center>
            )}

            {projectsQuery.data && (
              <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing="lg">
                <UnstyledButton type="button" className="sb-new-project-tile" onClick={openCreateDialog}>
                  <Plus size={18} />
                  <Text size="sm" fw={500} c="inherit">
                    Новый проект
                  </Text>
                </UnstyledButton>

                {projectsQuery.data.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onEdit={openEditDialog}
                    onDelete={openDeleteModal}
                  />
                ))}
              </SimpleGrid>
            )}
          </Stack>
        </Box>
      </Box>

      <ProjectDialog
        opened={dialog.opened}
        mode={dialog.mode}
        project={dialog.project}
        onClose={closeDialog}
      />

      <Modal
        opened={deleteModal.opened}
        onClose={closeDeleteModal}
        title="Удалить проект"
        size="var(--sb-dialog-width)"
        centered
        styles={{ body: { padding: 0 } }}
        closeOnClickOutside={!deleteMutation.isPending}
        closeOnEscape={!deleteMutation.isPending}
        closeButtonProps={{
          icon: <X size={18} />,
          size: 32,
          radius: 'md',
          disabled: deleteMutation.isPending,
          'aria-label': 'Закрыть',
        }}
      >
        <Stack gap="md" p="lg">
          <Text size="md">
            Проект &quot;{deleteModal.project?.title}&quot; будет удалён без возможности восстановления.
          </Text>
          {deleteMutation.isError && <FormAlert>{deleteErrorMessage(deleteMutation.error)}</FormAlert>}
        </Stack>
        <Group
          justify="flex-end"
          gap="xs"
          px="lg"
          py="md"
          style={{ borderTop: '1px solid var(--sb-border-subtle)' }}
        >
          <Button variant="default" disabled={deleteMutation.isPending} onClick={closeDeleteModal}>
            Отмена
          </Button>
          <Button
            color="red"
            loading={deleteMutation.isPending}
            onClick={() => deleteModal.project && deleteMutation.mutate(deleteModal.project.id)}
          >
            Удалить
          </Button>
        </Group>
      </Modal>
    </Stack>
  )
}
