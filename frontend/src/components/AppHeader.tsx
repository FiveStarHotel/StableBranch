import { Avatar, Box, Group, Image, Text } from '@mantine/core'
import { Link, useLocation } from 'react-router'

import { useMe } from '../api/auth'
import logo from '../assets/logo.svg'

export function AppHeader() {
  const { data: user } = useMe()
  const { pathname } = useLocation()
  const isProfile = pathname === '/profile'
  const isProjects = pathname === '/projects' || pathname.startsWith('/projects/')
  const initial = user?.username.slice(0, 1).toUpperCase() ?? ''

  return (
    <Group
      component="header"
      h="var(--sb-header-height)"
      px="lg"
      gap="md"
      align="center"
      style={{ flexShrink: 0, borderBottom: '1px solid var(--sb-border-subtle)' }}
    >
      <Link to="/projects" style={{ display: 'inline-flex', alignItems: 'center' }}>
        <Image src={logo} alt="StableBranch" h={32} w="auto" />
      </Link>
      <Box flex={1} />
      <Text
        component={Link}
        to="/projects"
        size="md"
        c={isProjects ? 'var(--mantine-color-text)' : 'dimmed'}
        className="sb-nav-link"
      >
        Мои проекты
      </Text>
      <Link
        to="/profile"
        className="sb-nav-link"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--mantine-spacing-xs)',
          color: isProfile ? 'var(--mantine-color-text)' : 'var(--mantine-color-dimmed)',
        }}
      >
        <Avatar
          size={28}
          radius="xl"
          styles={{
            placeholder: {
              backgroundColor: 'var(--sb-bg-sunken)',
              color: 'var(--mantine-color-dimmed)',
              fontSize: 'var(--mantine-font-size-xs)',
              fontWeight: 500,
            },
          }}
        >
          {initial}
        </Avatar>
        <Text span size="md">
          {user?.username}
        </Text>
      </Link>
    </Group>
  )
}
