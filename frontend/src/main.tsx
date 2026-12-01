import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import '@xyflow/react/dist/style.css'
import './index.css'

import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'

import { GuestOnly, RequireAuth } from './auth/guards'
import { EditorPage } from './pages/Editor'
import { LandingPage } from './pages/Landing'
import { LoginPage } from './pages/Login'
import { ProfilePage } from './pages/Profile'
import { ProjectsPage } from './pages/Projects'
import { RegisterPage } from './pages/Register'
import { ResetPasswordPage } from './pages/ResetPassword'
import { cssVariablesResolver, theme } from './theme'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})

const router = createBrowserRouter([
  { path: '/', Component: LandingPage },
  {
    Component: GuestOnly,
    children: [
      { path: '/login', Component: LoginPage },
      { path: '/register', Component: RegisterPage },
      { path: '/reset-password', Component: ResetPasswordPage },
    ],
  },
  {
    Component: RequireAuth,
    children: [
      { path: '/projects', Component: ProjectsPage },
      { path: '/projects/:id', Component: EditorPage },
      { path: '/profile', Component: ProfilePage },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="light">
      <Notifications position="top-right" />
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MantineProvider>
  </StrictMode>,
)
