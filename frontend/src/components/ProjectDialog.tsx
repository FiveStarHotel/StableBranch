import { Box, Button, Group, Modal, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { X } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { useNavigate } from 'react-router'

import { ApiError, commonErrorMessage } from '../api/client'
import { createProject, projectKey, projectsKey, updateProject } from '../api/projects'
import type { Project, ProjectCreate, ProjectUpdate } from '../api/types'
import { FormAlert } from './FormAlert'

type Props = {
  opened: boolean
  mode: 'create' | 'edit'
  project?: Project | null
  onClose: () => void
}

type FormProps = {
  mode: 'create' | 'edit'
  project: Project | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}

function projectErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 404) return 'Проект не найден'
  return commonErrorMessage(error)
}

function ProjectDialogForm({ mode, project, onClose, onPendingChange }: FormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const descriptionId = useId()

  const form = useForm({
    initialValues: {
      title: mode === 'edit' && project ? project.title : '',
      description: mode === 'edit' && project ? project.description : '',
    },
    validate: {
      title: (value) => {
        const trimmed = value.trim()
        if (!trimmed) return 'Введите название'
        if (trimmed.length > 128) return 'Не больше 128 символов'
        return null
      },
      description: (value) => (value.trim().length > 5000 ? 'Не больше 5000 символов' : null),
    },
  })

  const mutation = useMutation({
    mutationFn: (values: { title: string; description: string }) => {
      const title = values.title.trim()
      const description = values.description.trim()
      if (mode === 'create') {
        const payload: ProjectCreate = description ? { title, description } : { title }
        return createProject(payload)
      }
      if (!project) throw new Error('Project is required for edit')
      const payload: ProjectUpdate = {}
      if (title !== project.title) payload.title = title
      if (description !== project.description) payload.description = description
      return updateProject(project.id, payload)
    },
    onMutate: () => onPendingChange(true),
    onSettled: () => onPendingChange(false),
    onSuccess: (saved) => {
      if (mode === 'create') {
        queryClient.invalidateQueries({ queryKey: projectsKey })
        onClose()
        navigate(`/projects/${saved.id}`)
      } else {
        queryClient.setQueryData(projectKey(saved.id), saved)
        queryClient.invalidateQueries({ queryKey: projectsKey })
        onClose()
      }
    },
  })

  const hasChanges =
    mode === 'create' ||
    !project ||
    form.values.title.trim() !== project.title ||
    form.values.description.trim() !== project.description

  return (
    <form
      noValidate
      onSubmit={form.onSubmit((values) => {
        mutation.reset()
        mutation.mutate(values)
      })}
    >
      <Stack gap="md" p="lg">
        {mutation.isError && <FormAlert>{projectErrorMessage(mutation.error)}</FormAlert>}
        <TextInput
          label="Название"
          placeholder="Например, Хроники Эльдории"
          data-autofocus
          {...form.getInputProps('title')}
        />
        <Box>
          <Group justify="space-between" align="center" mb="xs">
            <Text component="label" htmlFor={descriptionId} size="md" fw={500}>
              Описание
            </Text>
            <Text size="xs" c="var(--sb-text-muted)">
              Необязательно
            </Text>
          </Group>
          <Textarea
            id={descriptionId}
            placeholder="О чём эта история"
            minRows={4}
            autosize
            {...form.getInputProps('description')}
          />
        </Box>
      </Stack>

      <Group
        justify="flex-end"
        gap="xs"
        px="lg"
        py="md"
        style={{ borderTop: '1px solid var(--sb-border-subtle)' }}
      >
        <Button variant="default" disabled={mutation.isPending} onClick={onClose}>
          Отмена
        </Button>
        <Button type="submit" loading={mutation.isPending} disabled={mode === 'edit' && !hasChanges}>
          {mode === 'create' ? 'Создать' : 'Сохранить'}
        </Button>
      </Group>
    </form>
  )
}

export function ProjectDialog({ opened, mode, project = null, onClose }: Props) {
  const [prevOpened, setPrevOpened] = useState(opened)
  const [session, setSession] = useState(0)
  const [pending, setPending] = useState(false)

  // Сбрасываем состояние формы и мутации при каждом новом открытии, не ломая анимацию закрытия
  if (opened !== prevOpened) {
    setPrevOpened(opened)
    if (opened) {
      setSession((current) => current + 1)
      setPending(false)
    }
  }

  const handleClose = () => {
    if (!pending) onClose()
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={mode === 'create' ? 'Новый проект' : 'Изменить проект'}
      size="var(--sb-dialog-width)"
      centered
      styles={{ body: { padding: 0 } }}
      closeOnClickOutside={!pending}
      closeOnEscape={!pending}
      closeButtonProps={{
        icon: <X size={18} />,
        size: 32,
        radius: 'md',
        disabled: pending,
        'aria-label': 'Закрыть',
      }}
    >
      <ProjectDialogForm
        key={session}
        mode={mode}
        project={project}
        onClose={onClose}
        onPendingChange={setPending}
      />
    </Modal>
  )
}
