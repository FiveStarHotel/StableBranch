import { Avatar, Box, Button, Container, Group, Image, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { ArrowRight } from '@phosphor-icons/react'
import { Link } from 'react-router'

import landingHero from '../assets/landing-hero.svg'
import logo from '../assets/logo.svg'
import { getAccessToken } from '../auth/tokens'

export function LandingPage() {
  const isAuthenticated = getAccessToken() !== null

  return (
    <Stack gap={0} mih="100vh" bg="var(--sb-bg-app)">
      {/* Шапка лендинга */}
      <Box
        component="header"
        h={64}
        style={{
          borderBottom: '1px solid var(--sb-border-subtle)',
          backgroundColor: 'var(--sb-bg-app)',
          flexShrink: 0,
        }}
      >
        <Container size="xl" h="100%" px="xl">
          <Group h="100%" justify="space-between" align="center">
            <Link to="/" className="sb-nav-link" style={{ display: 'inline-flex', alignItems: 'center' }}>
              <Image src={logo} alt="StableBranch" h={32} w="auto" />
            </Link>
            <Group gap="xs">
              {isAuthenticated ? (
                <Button component={Link} to="/projects" rightSection={<ArrowRight size={18} />}>
                  Мои проекты
                </Button>
              ) : (
                <>
                  <Button variant="default" component={Link} to="/login">
                    Войти
                  </Button>
                  <Button component={Link} to="/register">
                    Зарегистрироваться
                  </Button>
                </>
              )}
            </Group>
          </Group>
        </Container>
      </Box>

      {/* Hero-секция */}
      <Box
        component="section"
        pos="relative"
        style={{ overflow: 'hidden', borderBottom: '1px solid var(--sb-border-subtle)' }}
      >
        <Box
          aria-hidden="true"
          visibleFrom="md"
          pos="absolute"
          top={0}
          right={0}
          bottom={0}
          w="62%"
          style={{ pointerEvents: 'none' }}
        >
          <Image
            src={landingHero}
            alt=""
            w="100%"
            h="100%"
            fit="cover"
            style={{
              opacity: 0.92,
              maskImage: 'linear-gradient(to right, transparent 0%, black 28%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 28%)',
            }}
          />
        </Box>

        <Container size="xl" px="xl" py={{ base: 64, md: 112 }} pos="relative" style={{ zIndex: 1 }}>
          <Stack gap="lg" maw={560}>
            <Title
              order={1}
              style={{
                fontSize: 'clamp(36px, 5vw, 56px)',
                lineHeight: 1.07,
                fontWeight: 500,
              }}
            >
              Редактор нелинейных историй
            </Title>
            <Text size="lg" c="dimmed" style={{ lineHeight: 1.55 }}>
              Стройте ветвящиеся сюжеты на бесконечном полотне, описывайте персонажей, места и предметы и смотрите
              состояние мира на любом событии истории.
            </Text>
            <Box pt="xs">
              <Button
                size="lg"
                component={Link}
                to={isAuthenticated ? '/projects' : '/register'}
                rightSection={<ArrowRight size={18} />}
              >
                Начать работу
              </Button>
            </Box>
          </Stack>
        </Container>
      </Box>

      {/* Возможности */}
      <Box component="section" id="features" py={{ base: 48, md: 80 }}>
        <Container size="xl" px="xl">
          <Stack gap={48}>
            <Stack gap="xs" maw={600}>
              <Title order={2} style={{ fontSize: '32px', lineHeight: 1.25 }}>
                Возможности
              </Title>
              <Text size="lg" c="dimmed">
                Сюжет растёт деревом событий, а редактор помнит, что стало с каждым героем на любой ветке
              </Text>
            </Stack>

            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="xl">
              {/* Карточка 1: Дерево событий */}
              <Stack gap="md">
                <Paper
                  withBorder
                  radius="lg"
                  p="lg"
                  h={276}
                  className="dotted-canvas"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Group gap="md" align="center" wrap="nowrap" w="100%">
                    <Paper withBorder radius="md" p="xs" flex={1}>
                      <Stack gap={4}>
                        <Box
                          px={6}
                          py={2}
                          w="fit-content"
                          style={{ backgroundColor: 'var(--sb-bg-sunken)', borderRadius: '4px' }}
                        >
                          <Text size="xs" fw={500} c="dimmed">
                            Старт
                          </Text>
                        </Box>
                        <Text size="sm" fw={500}>
                          Пробуждение
                        </Text>
                        <Text size="xs" c="var(--sb-text-muted)">
                          Сущностей: 1
                        </Text>
                      </Stack>
                    </Paper>

                    <Stack gap="sm" flex={1}>
                      <Paper
                        radius="md"
                        p="xs"
                        style={{
                          border: '2px solid var(--mantine-color-accent-6)',
                        }}
                      >
                        <Stack gap={4}>
                          <Text size="sm" fw={500}>
                            Галстук и вентилятор
                          </Text>
                          <Text size="xs" c="var(--sb-text-muted)">
                            Сущностей: 1
                          </Text>
                        </Stack>
                      </Paper>
                      <Paper withBorder radius="md" p="xs">
                        <Stack gap={4}>
                          <Text size="sm" fw={500}>
                            Второй ботинок
                          </Text>
                          <Text size="xs" c="var(--sb-text-muted)">
                            Сущностей: 1
                          </Text>
                        </Stack>
                      </Paper>
                    </Stack>
                  </Group>
                </Paper>
                <Stack gap={4}>
                  <Title order={3}>Дерево событий</Title>
                  <Text size="md" c="dimmed">
                    Событие - сцена или квест. Соединяйте события в ветви: каждая ветвь - свой таймлайн
                  </Text>
                </Stack>
              </Stack>

              {/* Карточка 2: Сущности и трейты */}
              <Stack gap="md">
                <Paper
                  withBorder
                  radius="lg"
                  p="md"
                  h={276}
                  className="dotted-canvas"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Paper withBorder radius="md" p="md" w="100%">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center">
                        <Group gap="xs">
                          <Avatar
                            size={24}
                            radius="sm"
                            styles={{
                              placeholder: {
                                backgroundColor: 'var(--sb-bg-sunken)',
                                color: 'var(--mantine-color-dimmed)',
                                fontSize: '12px',
                                fontWeight: 500,
                              },
                            }}
                          >
                            Д
                          </Avatar>
                          <Text size="md" fw={500}>
                            Детектив
                          </Text>
                        </Group>
                        <Text size="xs" c="var(--sb-text-muted)">
                          Базовое состояние
                        </Text>
                      </Group>

                      <Text className="sb-story-text" size="sm">
                        Очнулся на полу. Имени не помнит
                      </Text>

                      <Stack gap={4} pt="xs" style={{ borderTop: '1px solid var(--sb-border-subtle)' }}>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            галстук
                          </Text>
                          <Text size="md">на вентиляторе</Text>
                        </Group>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            стиль
                          </Text>
                          <Text size="md">никакой</Text>
                        </Group>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            обувь
                          </Text>
                          <Text size="md">один ботинок</Text>
                        </Group>
                      </Stack>
                    </Stack>
                  </Paper>
                </Paper>
                <Stack gap={4}>
                  <Title order={3}>Сущности и трейты</Title>
                  <Text size="md" c="dimmed">
                    Персонажи, места и предметы с описанием в markdown и трейтами вида «обувь: один ботинок»
                  </Text>
                </Stack>
              </Stack>

              {/* Карточка 3: Состояние мира */}
              <Stack gap="md">
                <Paper
                  withBorder
                  radius="lg"
                  p="md"
                  h={276}
                  className="dotted-canvas"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Paper withBorder radius="md" p="md" w="100%">
                    <Stack gap="xs">
                      <Stack gap={0}>
                        <Text size="xs" c="var(--sb-text-muted)">
                          Состояние после события
                        </Text>
                        <Text size="md" fw={500}>
                          Галстук и вентилятор
                        </Text>
                      </Stack>

                      <Stack gap={4} pt="xs" style={{ borderTop: '1px solid var(--sb-border-subtle)' }}>
                        <Group justify="space-between" mb={2}>
                          <Group gap="xs">
                            <Avatar
                              size={24}
                              radius="sm"
                              styles={{
                                placeholder: {
                                  backgroundColor: 'var(--sb-bg-sunken)',
                                  color: 'var(--mantine-color-dimmed)',
                                  fontSize: '12px',
                                  fontWeight: 500,
                                },
                              }}
                            >
                              Д
                            </Avatar>
                            <Text size="md" fw={500}>
                              Детектив
                            </Text>
                          </Group>
                          <Text size="xs" c="var(--sb-text-muted)">
                            Изменено: 2
                          </Text>
                        </Group>

                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            галстук
                          </Text>
                          <span className="sb-trait-pill">на шее</span>
                        </Group>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            стиль
                          </Text>
                          <span className="sb-trait-pill">кошмарный</span>
                        </Group>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            обувь
                          </Text>
                          <Text size="md">один ботинок</Text>
                        </Group>
                        <Group gap="md">
                          <Text size="sm" c="dimmed" w={72}>
                            значок
                          </Text>
                          <Text size="md">потерян</Text>
                        </Group>
                      </Stack>
                    </Stack>
                  </Paper>
                </Paper>
                <Stack gap={4}>
                  <Title order={3}>Состояние мира</Title>
                  <Text size="md" c="dimmed">
                    Выберите событие - редактор покажет, как изменились сущности на пути от старта до него
                  </Text>
                </Stack>
              </Stack>
            </SimpleGrid>
          </Stack>
        </Container>
      </Box>

      {/* Футер */}
      <Box component="footer" bg="var(--sb-bg-sunken)" mt="auto" py="xl">
        <Container size="xl" px="xl">
          <Stack gap="xl">
            <Group gap={64} align="flex-start" wrap="wrap">
              <Stack gap="xs">
                <Text size="md" fw={500}>
                  Сервис
                </Text>
                <Stack gap={6}>
                  <Text component={Link} to="/" size="sm" c="dimmed" className="sb-nav-link">
                    Главная
                  </Text>
                  <Text component="a" href="#features" size="sm" c="dimmed" className="sb-nav-link">
                    Возможности
                  </Text>
                </Stack>
              </Stack>

              <Stack gap="xs">
                <Text size="md" fw={500}>
                  Аккаунт
                </Text>
                <Stack gap={6}>
                  <Text component={Link} to="/login" size="sm" c="dimmed" className="sb-nav-link">
                    Вход
                  </Text>
                  <Text component={Link} to="/register" size="sm" c="dimmed" className="sb-nav-link">
                    Регистрация
                  </Text>
                  <Text component={Link} to="/reset-password" size="sm" c="dimmed" className="sb-nav-link">
                    Восстановление пароля
                  </Text>
                </Stack>
              </Stack>

              <Stack gap="xs">
                <Text size="md" fw={500}>
                  Работа
                </Text>
                <Stack gap={6}>
                  <Text component={Link} to="/projects" size="sm" c="dimmed" className="sb-nav-link">
                    Мои проекты
                  </Text>
                  <Text component={Link} to="/profile" size="sm" c="dimmed" className="sb-nav-link">
                    Профиль
                  </Text>
                </Stack>
              </Stack>
            </Group>

            <Box pt="md" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
              <Text size="xs" c="var(--sb-text-muted)" ta="center">
                Stable Branch 2026
              </Text>
            </Box>
          </Stack>
        </Container>
      </Box>
    </Stack>
  )
}
