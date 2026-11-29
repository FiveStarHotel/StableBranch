import {
  Button,
  createTheme,
  Input,
  InputWrapper,
  Menu,
  Modal,
  Paper,
  PasswordInput,
  PinInput,
  Textarea,
  type CSSVariablesResolver,
} from '@mantine/core'

// Токены из docs/design.md. Hex-значения живут только здесь.
const tokens = {
  bgCanvas: '#F2F0EB',
  bgApp: '#F8F7F4',
  bgSurface: '#FFFFFF',
  bgSunken: '#ECE9E3',
  borderDefault: 'rgba(42, 39, 35, 0.1)',
  borderSubtle: 'rgba(42, 39, 35, 0.06)',
  canvasDot: '#D3CEC5',
  textPrimary: '#2A2723',
  textSecondary: '#67615A',
  textMuted: '#8C857B',
  accent: '#2F6A5F',
  danger: '#A9503F',
}

export const theme = createTheme({
  colors: {
    // 0 - accent/soft, 6 - accent/default, 7 - accent/hover
    accent: ['#E3ECE8', '#C9DAD4', '#A9C4BB', '#87ADA2', '#63958A', '#467F73', '#2F6A5F', '#26574E', '#1E463F', '#163530'],
    // 0 - danger/soft, 6 - danger/default
    red: ['#F5E6E2', '#EBCBC3', '#DFAEA3', '#D39183', '#C67765', '#B9614F', '#A9503F', '#8E4335', '#73362B', '#582920'],
  },
  primaryColor: 'accent',
  primaryShade: 6,
  white: tokens.bgSurface,
  black: tokens.textPrimary,

  fontFamily: '"Golos Text", system-ui, sans-serif',
  headings: {
    fontFamily: '"Golos Text", system-ui, sans-serif',
    fontWeight: '500',
    sizes: {
      h1: { fontSize: '32px', lineHeight: '1.25' },
      h2: { fontSize: '20px', lineHeight: '1.4' },
      h3: { fontSize: '16px', lineHeight: '1.5' },
    },
  },
  fontSizes: { xs: '12px', sm: '13px', md: '14px', lg: '16px', xl: '20px' },
  lineHeights: { xs: '1.3333', sm: '1.5385', md: '1.4286', lg: '1.5', xl: '1.4' },
  spacing: { xs: '8px', sm: '12px', md: '16px', lg: '24px', xl: '32px' },
  radius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
  defaultRadius: 'md',
  shadows: {
    md: '0 8px 24px rgba(41, 38, 36, 0.06)',
    lg: '0 8px 24px rgba(41, 38, 36, 0.1)',
    xl: '0 16px 48px rgba(41, 38, 36, 0.12)',
  },

  components: {
    Button: Button.extend({
      defaultProps: { size: 'sm' },
      styles: { root: { fontWeight: 500 } },
      // Размер L из макетов: 40px, шрифт кнопки 13px
      vars: (_theme, props) =>
        props.size === 'lg'
          ? { root: { '--button-height': '40px', '--button-fz': 'var(--mantine-font-size-sm)' } }
          : { root: {} },
    }),
    Input: Input.extend({
      styles: { input: { fontSize: 'var(--mantine-font-size-md)' } },
    }),
    InputWrapper: InputWrapper.extend({
      styles: {
        label: { fontSize: 'var(--mantine-font-size-md)', marginBottom: 'var(--mantine-spacing-xs)' },
      },
    }),
    PasswordInput: PasswordInput.extend({
      defaultProps: { visibilityToggleButtonProps: { 'aria-label': 'Показать пароль' } },
    }),
    Menu: Menu.extend({
      defaultProps: { shadow: 'lg' },
      styles: {
        dropdown: {
          padding: '4px',
          borderRadius: 'var(--sb-radius-menu)',
          borderColor: 'var(--mantine-color-default-border)',
        },
        divider: {
          borderColor: 'var(--sb-border-subtle)',
          margin: '2px 0',
        },
        item: {
          borderRadius: 'var(--mantine-radius-sm)',
          fontSize: 'var(--mantine-font-size-md)',
          padding: '4px 8px',
        },
        itemSection: {
          marginInlineEnd: '8px',
        },
      },
    }),
    Modal: Modal.extend({
      defaultProps: {
        radius: 'xl',
        shadow: 'xl',
        overlayProps: { color: tokens.textPrimary, backgroundOpacity: 0.32 },
      },
      styles: {
        content: {
          backgroundColor: 'var(--mantine-color-white)',
        },
        header: {
          backgroundColor: 'var(--mantine-color-white)',
          padding: '20px 16px 20px 24px',
          borderBottom: '1px solid var(--sb-border-subtle)',
        },
        title: {
          fontSize: 'var(--mantine-font-size-xl)',
          fontWeight: 500,
          lineHeight: 'var(--mantine-line-height-xl)',
        },
        body: {
          padding: 'var(--mantine-spacing-lg)',
        },
      },
    }),
    // Фон приложения - bg/app, а карточки и панели - bg/surface
    Paper: Paper.extend({ defaultProps: { bg: 'white' } }),
    Textarea: Textarea.extend({
      styles: {
        input: {
          fontSize: 'var(--mantine-font-size-md)',
          paddingTop: 'var(--mantine-spacing-xs)',
          paddingBottom: 'var(--mantine-spacing-xs)',
        },
      },
    }),
    PinInput: PinInput.extend({
      defaultProps: { placeholder: '' },
      styles: {
        root: { width: '100%' },
        pinInput: { flex: 1 },
        input: { width: '100%', fontSize: 'var(--mantine-font-size-xl)' },
      },
    }),
  },
})

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {
    '--sb-bg-canvas': tokens.bgCanvas,
    '--sb-bg-app': tokens.bgApp,
    '--sb-bg-sunken': tokens.bgSunken,
    '--sb-border-subtle': tokens.borderSubtle,
    '--sb-canvas-dot': tokens.canvasDot,
    '--sb-text-muted': tokens.textMuted,
    '--sb-header-height': '56px',
    '--sb-toolbar-height': '52px',
    '--sb-auth-card-width': '400px',
    '--sb-dialog-width': '480px',
    '--sb-projects-max-width': '1200px',
    '--sb-projects-pad-y': '40px',
    '--sb-project-preview-height': '148px',
    '--sb-project-tile-height': '282px',
    '--sb-menu-width': '200px',
    '--sb-radius-menu': '10px',
    '--sb-transition': '150ms cubic-bezier(0.22, 1, 0.36, 1)',
  },
  light: {
    '--mantine-color-body': tokens.bgApp,
    '--mantine-color-text': tokens.textPrimary,
    '--mantine-color-dimmed': tokens.textSecondary,
    '--mantine-color-placeholder': tokens.textMuted,
    '--mantine-color-default-border': tokens.borderDefault,
    '--mantine-color-default-hover': tokens.bgSunken,
    '--mantine-color-error': tokens.danger,
    '--mantine-color-anchor': tokens.accent,
  },
  dark: {},
})
