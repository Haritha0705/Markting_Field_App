'use client';
import { createTheme } from '@mui/material/styles';

/*
 * MUI theme mapped 1:1 onto the app's design tokens in globals.css.
 * Colours are the same hex values as the CSS variables; component overrides
 * use the CSS variables directly so both stay in step with <html data-theme>.
 */

declare module '@mui/material/Paper' {
  interface PaperPropsVariantOverrides {
    /** .glass-card: large radius with shadow */
    glass: true;
    /** .glass-card-md: medium radius, no shadow */
    glassMd: true;
  }
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, Roboto, sans-serif";
const FOCUS_RING = '0 0 0 4px rgba(47,210,122,.16), 0 0 24px -6px rgba(47,210,122,.5)';

export const muiTheme = createTheme({
  cssVariables: { colorSchemeSelector: 'data-theme', cssVarPrefix: 'mui' },
  defaultColorScheme: 'dark',
  colorSchemes: {
    dark: {
      palette: {
        primary: { main: '#3BDB86', dark: '#25B866', light: '#5CE6A0', contrastText: '#03120A' },
        success: { main: '#3BDB86', contrastText: '#03120A' },
        warning: { main: '#F5B04C', contrastText: '#1A1206' },
        error: { main: '#FF6B5E', contrastText: '#FFFFFF' },
        info: { main: '#8DB8FF' },
        background: { default: '#050B08', paper: '#0B1510' },
        text: { primary: '#EAF5EE', secondary: '#8FA79A', disabled: '#5F7568' },
        divider: 'rgba(255,255,255,.09)',
      },
    },
    light: {
      palette: {
        primary: { main: '#1A7A44', dark: '#154A2E', light: '#33A857', contrastText: '#FFFFFF' },
        success: { main: '#1A7A44', contrastText: '#FFFFFF' },
        warning: { main: '#DD8A2B', contrastText: '#FFFFFF' },
        error: { main: '#D3564A', contrastText: '#FFFFFF' },
        info: { main: '#3A6FD8' },
        background: { default: '#F2F4F0', paper: '#FFFFFF' },
        text: { primary: '#17281E', secondary: '#657469', disabled: '#9AA79E' },
        divider: '#E7EAE5',
      },
    },
  },
  // Same widths the stylesheet uses: 640 (two-column forms), 769 (admin sidebar), 1280, 1920
  breakpoints: { values: { xs: 0, sm: 640, md: 769, lg: 1280, xl: 1920 } },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FONT,
    button: { textTransform: 'none', fontWeight: 800 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { background: 'var(--bg)', color: 'var(--ink)', fontFamily: FONT },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': { outline: '2px solid var(--green-700)', outlineOffset: 2 },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 15,
          fontSize: 15,
          fontWeight: 800,
          lineHeight: 1.35,
          gap: 8,
          padding: '13px 18px',
          minHeight: 48,
          fontFamily: FONT,
          transition: 'transform .15s ease, filter .2s ease, border-color .2s ease',
          '&:active': { transform: 'scale(.97)' },
          '& .MuiButton-startIcon': { margin: 0 },
          variants: [
            {
              props: { variant: 'contained' },
              style: {
                background: 'var(--acc)',
                color: 'var(--on)',
                boxShadow: '0 14px 28px -10px rgba(47,210,122,.6), inset 0 1px 0 rgba(255,255,255,.35)',
                '&:hover': { background: 'var(--acc)', filter: 'brightness(1.06)', boxShadow: '0 14px 28px -10px rgba(47,210,122,.6), inset 0 1px 0 rgba(255,255,255,.35)' },
                '&.Mui-disabled': { background: 'var(--acc)', color: 'var(--on)', opacity: 0.5 },
              },
            },
            {
              props: { variant: 'contained', color: 'error' },
              style: {
                background: 'var(--red-600)',
                color: '#fff',
                boxShadow: '0 14px 28px -10px rgba(255,107,94,.4)',
                '&:hover': { background: 'var(--red-600)', boxShadow: '0 14px 28px -10px rgba(255,107,94,.4)' },
                '&.Mui-disabled': { background: 'var(--red-600)', color: '#fff', opacity: 0.5 },
              },
            },
            {
              props: { variant: 'outlined' },
              style: {
                border: '1px solid var(--edge)',
                background: 'var(--glass)',
                color: 'var(--green-700)',
                backdropFilter: 'blur(14px)',
                '&:hover': { borderColor: 'var(--green-600)', background: 'var(--glass)' },
                '&.Mui-disabled': { border: '1px solid var(--edge)', color: 'var(--green-700)', opacity: 0.5 },
              },
            },
            {
              props: { variant: 'outlined', color: 'error' },
              style: { color: 'var(--red-600)', '&:hover': { borderColor: 'var(--red-600)' }, '&.Mui-disabled': { color: 'var(--red-600)' } },
            },
            {
              props: { variant: 'text' },
              style: {
                minHeight: 0,
                minWidth: 0,
                padding: '6px 8px',
                fontSize: 12.5,
                fontWeight: 700,
                borderRadius: 10,
                color: 'var(--green-700)',
                '&:hover': { background: 'var(--green-tint)' },
                '&.Mui-disabled': { color: 'var(--ink-faint)' },
              },
            },
            { props: { variant: 'text', color: 'error' }, style: { color: 'var(--red-600)', '&:hover': { background: 'rgba(255,107,94,.1)' } } },
            { props: { variant: 'text', color: 'inherit' }, style: { color: 'var(--ink-soft)', '&:hover': { background: 'var(--green-tint)' } } },
            {
              props: { size: 'small' },
              style: { minHeight: 38, padding: '8px 14px', fontSize: 12.5, borderRadius: 12 },
            },
            { props: { size: 'small', variant: 'text' }, style: { minHeight: 0, padding: '4px 6px' } },
          ],
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          width: 40,
          height: 40,
          flexShrink: 0,
          color: 'var(--ink)',
          background: 'var(--glass)',
          border: '1px solid var(--edge)',
          backdropFilter: 'blur(14px)',
          transition: 'transform .15s ease, background .2s ease',
          '&:hover': { background: 'var(--green-tint)' },
          '&:active': { transform: 'scale(.9)' },
          '& svg': { width: 18, height: 18 },
          variants: [{ props: { size: 'small' }, style: { width: 34, height: 34, '& svg': { width: 15, height: 15 } } }],
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          color: 'var(--ink)',
          variants: [
            {
              props: { variant: 'elevation' },
              style: {
                backgroundColor: 'var(--bg)',
                backgroundImage: 'var(--glass)',
                border: '1px solid var(--edge)',
                boxShadow: 'var(--shadow)',
              },
            },
            {
              props: { variant: 'glass' },
              style: {
                background: 'var(--glass)',
                border: '1px solid var(--edge)',
                backdropFilter: 'blur(14px)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow)',
              },
            },
            {
              props: { variant: 'glassMd' },
              style: {
                background: 'var(--glass)',
                border: '1px solid var(--edge)',
                backdropFilter: 'blur(14px)',
                borderRadius: 'var(--radius-md)',
              },
            },
          ],
        },
      },
    },
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: {
          position: 'static',
          transform: 'none',
          display: 'block',
          fontSize: 12,
          fontWeight: 800,
          color: 'var(--ink-soft)',
          marginBottom: 6,
          letterSpacing: 0.1,
          whiteSpace: 'normal',
          maxWidth: 'none',
          lineHeight: 1.4,
          '&.Mui-focused': { color: 'var(--ink-soft)' },
          '&.Mui-error': { color: 'var(--ink-soft)' },
          '& .MuiFormLabel-asterisk': { color: 'var(--ink-soft)' },
        },
      },
    },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          borderRadius: 14,
          background: 'var(--glass)',
          backdropFilter: 'blur(14px)',
          color: 'var(--ink)',
          fontFamily: FONT,
          fontSize: 14.5,
          fontWeight: 600,
          transition: 'border-color .2s ease, box-shadow .2s ease',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--edge)', top: 0, '& legend': { display: 'none' } },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--edge)' },
          '&.Mui-focused': { boxShadow: FOCUS_RING },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--green-700)', borderWidth: 1 },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--red-600)' },
          '&.Mui-disabled': { opacity: 0.7 },
          '&.Mui-disabled .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--edge)' },
          '& .MuiInputAdornment-root': { color: 'var(--green-700)', marginRight: 10, '& svg': { width: 17, height: 17 } },
          '& .MuiInputAdornment-positionEnd': { marginRight: 0, marginLeft: 6, color: 'var(--ink-faint)' },
          '@media (pointer: coarse)': { fontSize: 16 },
          '& .MuiInputBase-inputAdornedStart': { paddingLeft: 0 },
          '& .MuiInputBase-inputMultiline': { padding: 0, resize: 'vertical' },
        },
        input: {
          padding: '13px 14px',
          height: '1.4375em',
          '&::placeholder': { color: 'var(--ink-faint)', opacity: 1 },
          '&.Mui-disabled': { WebkitTextFillColor: 'var(--ink)' },
        },
        adornedStart: { paddingLeft: 14 },
        adornedEnd: { paddingRight: 8 },
        multiline: { padding: '13px 14px' },
      },
    },
    MuiSelect: {
      styleOverrides: {
        icon: { color: 'var(--ink-soft)', right: 12 },
        select: { '&.MuiInputBase-input': { paddingRight: 40 } },
      },
    },
    MuiMenu: {
      defaultProps: { slotProps: { paper: { sx: { mt: 0.75 } } } },
      styleOverrides: {
        paper: { borderRadius: 14, maxHeight: 280 },
        list: { padding: 6 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          padding: '11px 12px',
          borderRadius: 10,
          fontSize: 14,
          fontWeight: 600,
          minHeight: 0,
          '&:hover, &.Mui-focusVisible': { background: 'var(--green-tint)', outline: 'none' },
          '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible': { background: 'var(--green-tint-2)', color: 'var(--green-700)' },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          display: 'flex',
          width: '100%',
          background: 'rgba(255,255,255,.06)',
          border: '1px solid var(--edge)',
          borderRadius: 13,
          padding: 4,
          gap: 4,
          '& .MuiToggleButton-root': { margin: '0 !important', border: '0 !important', borderRadius: '10px !important' },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          flex: 1,
          minWidth: 0,
          padding: '10px 4px',
          minHeight: 40,
          fontFamily: FONT,
          fontSize: 12.5,
          fontWeight: 700,
          lineHeight: 1.25,
          textTransform: 'none',
          color: 'var(--ink-soft)',
          transition: 'all .25s cubic-bezier(.22,.61,.36,1)',
          '&:hover': { background: 'var(--green-tint)' },
          '&.Mui-selected, &.Mui-selected:hover': {
            background: 'rgba(47,210,122,.2)',
            color: 'var(--green-700)',
            boxShadow: 'inset 0 0 0 1px rgba(47,210,122,.35)',
          },
          '@media (max-width: 359px)': { fontSize: 11.5, padding: '10px 2px' },
        },
      },
    },
    MuiTabs: {
      defaultProps: { variant: 'scrollable', scrollButtons: false },
      styleOverrides: {
        root: { minHeight: 0 },
        indicator: { display: 'none' },
        list: { gap: 8 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 36,
          minWidth: 0,
          padding: '8px 15px',
          borderRadius: 20,
          border: '1px solid var(--edge)',
          background: 'var(--glass)',
          backdropFilter: 'blur(14px)',
          fontFamily: FONT,
          fontSize: 12.5,
          fontWeight: 700,
          lineHeight: 1.2,
          textTransform: 'none',
          color: 'var(--ink-soft)',
          transition: 'all .2s ease',
          '&:hover': { borderColor: 'var(--green-500)' },
          '&.Mui-selected': { background: 'var(--acc)', borderColor: 'transparent', color: 'var(--on)' },
        },
      },
    },
    MuiChip: {
      defaultProps: { size: 'small' },
      styleOverrides: {
        root: { height: 'auto', borderRadius: 20, fontSize: 10.5, fontWeight: 800, letterSpacing: 0.2, fontFamily: FONT },
        label: { padding: '4px 9px', whiteSpace: 'nowrap' },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: { background: 'var(--acc)', color: 'var(--on)', fontWeight: 800, fontFamily: FONT },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12, fontSize: 13, fontWeight: 600, padding: '4px 14px', alignItems: 'center', fontFamily: FONT,
          variants: [
            { props: { severity: 'error' }, style: { background: 'rgba(255,107,94,.14)', border: '1px solid rgba(255,107,94,.3)', color: 'var(--red-600)' } },
          ],
        },
        message: { padding: '6px 0', overflowWrap: 'anywhere' },
      },
    },
    MuiSnackbar: {
      defaultProps: { anchorOrigin: { vertical: 'bottom', horizontal: 'center' } },
      styleOverrides: {
        root: { left: 20, right: 20, bottom: 'calc(90px + env(safe-area-inset-bottom)) !important', transform: 'none' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 'var(--radius-lg)', margin: 16, width: 'calc(100% - 32px)' },
      },
    },
    MuiBackdrop: {
      styleOverrides: { root: { variants: [{ props: { invisible: false }, style: { background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(3px)' } }] } },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontSize: 17, fontWeight: 800, padding: '20px 22px 6px' } },
    },
    MuiDialogContent: {
      styleOverrides: { root: { padding: '10px 22px' } },
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: '12px 22px 20px', gap: 10, '& > :not(style) ~ :not(style)': { marginLeft: 0 } } },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { width: 48, height: 26, padding: 0 },
        switchBase: {
          padding: 3,
          color: '#fff',
          '&.Mui-checked': { transform: 'translateX(22px)', color: '#fff' },
          '&.Mui-checked + .MuiSwitch-track': { background: 'var(--green-700)', opacity: 1 },
          '&.Mui-focusVisible + .MuiSwitch-track': { outline: '2px solid var(--green-700)', outlineOffset: 2 },
        },
        thumb: { width: 20, height: 20, boxShadow: 'none' },
        track: { borderRadius: 13, background: 'var(--line)', opacity: 1 },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: { color: 'var(--ink-faint)', padding: 6, '&.Mui-checked': { color: 'var(--green-600)' } },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 5, borderRadius: 5, background: 'var(--line)' },
        bar: { borderRadius: 5, background: 'var(--acc)' },
      },
    },
    MuiCircularProgress: {
      styleOverrides: { root: { color: 'var(--green-700)' } },
    },
    MuiStepConnector: {
      styleOverrides: {
        line: { borderColor: 'var(--line)', borderTopWidth: 2 },
        root: {
          '&.Mui-active .MuiStepConnector-line, &.Mui-completed .MuiStepConnector-line': { borderColor: 'var(--green-700)' },
        },
      },
    },
    MuiStepLabel: {
      styleOverrides: {
        label: {
          fontFamily: FONT,
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--ink-faint)',
          '&.Mui-active': { color: 'var(--green-700)', fontWeight: 800 },
          '&.Mui-completed': { color: 'var(--ink-soft)', fontWeight: 700 },
          '&.MuiStepLabel-alternativeLabel': { marginTop: 6 },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: '1px solid var(--line)', padding: '12px 16px', fontSize: 13, color: 'inherit', fontFamily: FONT },
        head: { fontWeight: 700, color: 'var(--ink-soft)', fontSize: 11.5 },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } },
    },
    MuiDrawer: {
      styleOverrides: { paper: { borderRadius: 0, borderTop: 0, borderBottom: 0, borderLeft: 0, boxShadow: 'none' } },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: { '&:hover': { background: 'var(--green-tint)' } },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { fontSize: 12, fontWeight: 600, background: 'var(--green-900)', color: '#fff' } },
    },
  },
});
