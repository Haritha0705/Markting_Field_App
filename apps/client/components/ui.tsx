'use client';
import { ElementType, ReactNode, useId, useState } from 'react';
import Link from 'next/link';
import Alert from '@mui/material/Alert';
import Avatar, { AvatarProps } from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField, { TextFieldProps } from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import { ChevronDownIcon, EyeIcon, EyeOffIcon } from './icons';

/** Inline error message (MUI Alert), as on the login pages. */
export function ErrorBox({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <Alert severity="error" icon={false} sx={{ mb: 1.75, gridColumn: '1 / -1' }}>
      {children}
    </Alert>
  );
}

/** Dashed green note strip (.info-strip). */
export function InfoStrip({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box
      role="note"
      sx={[
        {
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px',
          background: 'var(--green-tint)', border: '1px dashed var(--green-500)', borderRadius: 'var(--radius-sm)',
          p: '10px 13px', mb: 2, fontSize: 11.5, color: 'var(--ink)', lineHeight: 1.5,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ py: 3.5, px: 2, textAlign: 'center', fontSize: 13, color: 'var(--ink-soft)' }}>
      {children}
    </Box>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <Box role="status" aria-label={label} sx={{ display: 'flex', justifyContent: 'center', p: 3.5, gridColumn: '1 / -1' }}>
      <CircularProgress size={22} thickness={5} />
    </Box>
  );
}

/** Two-column label/value row used on detail cards. */
export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 1.25, borderBottom: '1px solid var(--line)' }}>
      <Box component="span" sx={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{label}</Box>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 700, textAlign: 'right', overflowWrap: 'anywhere' }}>{value || '-'}</Box>
    </Box>
  );
}

/** Page heading with an optional subtitle (admin pages). */
export function PageHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" sx={{ fontSize: { xs: 21, md: 24 }, fontWeight: 800, lineHeight: 1.25 }}>{title}</Typography>
        {subtitle && <Typography sx={{ fontSize: 13, color: 'var(--ink-soft)', mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {action}
    </Box>
  );
}

/** Mobile page header: optional back button, title, optional trailing content. */
export function MobileHeader({ title, onBack, children }: { title: ReactNode; onBack?: () => void; children?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, pt: 1.75, pb: 0.75 }}>
      {onBack && <BackButton onClick={onBack} />}
      <Typography component="h1" sx={{ fontSize: 18, fontWeight: 800, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{title}</Typography>
      {children}
    </Box>
  );
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <IconButton onClick={onClick} aria-label="Back">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 5 8 12 15 19" /></svg>
    </IconButton>
  );
}

/** Section heading inside a page. */
export function SectionTitle({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Typography component="h2" sx={[{ fontSize: 15, fontWeight: 800, lineHeight: 1.3 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      {children}
    </Typography>
  );
}

// ── Form controls ──

type FieldProps = Omit<TextFieldProps, 'variant'> & {
  /** Icon shown at the start of the input */
  icon?: ReactNode;
  /** Applied to the native <input> (min, max, step, maxLength, inputMode, pattern…) */
  htmlInput?: Record<string, unknown>;
};

/** Labelled text input styled like the old .field-input (MUI TextField). */
export function Field({ icon, htmlInput, slotProps, fullWidth = true, ...props }: FieldProps) {
  return (
    <TextField
      {...props}
      fullWidth={fullWidth}
      variant="outlined"
      slotProps={{
        ...slotProps,
        input: {
          ...(icon ? { startAdornment: <InputAdornment position="start">{icon}</InputAdornment> } : {}),
          ...(slotProps?.input as object),
        },
        htmlInput: { ...htmlInput, ...(slotProps?.htmlInput as object) },
      }}
    />
  );
}

/** Password input with a show/hide button. */
export function PasswordField({ icon, ...props }: FieldProps) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      icon={icon}
      type={show ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                edge="end"
                sx={{ border: 0, background: 'none', color: 'var(--ink-faint)', width: 36, height: 36, backdropFilter: 'none' }}
              >
                {show ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

/** Dropdown (MUI select TextField); the list opens directly under the field. */
export function Select({
  label,
  value,
  options,
  onChange,
  icon,
  disabled,
  id,
}: {
  label?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  icon?: ReactNode;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <Field
      select
      id={id}
      label={label}
      value={value}
      icon={icon}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{
        select: {
          displayEmpty: true,
          IconComponent: (p: { className?: string }) => <ChevronDownIcon size={17} className={p.className} />,
          MenuProps: { slotProps: { paper: { sx: { mt: 0.75 } } } },
        },
      }}
    >
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
      ))}
    </Field>
  );
}

/** Segmented control (.segmented) built on ToggleButtonGroup. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <Box>
      {label && (
        <Box component="span" id={id} sx={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--ink-soft)', mb: 0.75, letterSpacing: 0.1 }}>
          {label}
        </Box>
      )}
      <ToggleButtonGroup
        exclusive
        value={value}
        onChange={(_, v: T | null) => v !== null && onChange(v)}
        aria-labelledby={label ? id : undefined}
      >
        {options.map((o) => (
          <ToggleButton key={o.value} value={o.value}>{o.label}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

/** Pill tabs (.tab) built on MUI Tabs. */
export function PillTabs<T extends string>({
  value,
  items,
  onChange,
  label,
  sx,
}: {
  value: T;
  items: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  label: string;
  sx?: SxProps<Theme>;
}) {
  return (
    <Tabs value={value} onChange={(_, v: T) => onChange(v)} aria-label={label} sx={sx}>
      {items.map((t) => (
        <Tab key={t.value} value={t.value} label={t.label} disableRipple />
      ))}
    </Tabs>
  );
}

// ── Display ──

export type BadgeTone = 'verified' | 'pending' | 'rejected';
const BADGE_SX: Record<BadgeTone, SxProps<Theme>> = {
  verified: { background: 'var(--green-tint-2)', color: 'var(--green-700)' },
  pending: { background: 'var(--orange-tint)', color: 'var(--orange-600)' },
  rejected: { background: 'rgba(255,107,94,.14)', color: 'var(--red-600)' },
};

/** Status badge (MUI Chip) in the app's three tones. */
export function Badge({ tone, children, sx }: { tone: BadgeTone; children: ReactNode; sx?: SxProps<Theme> }) {
  return <Chip label={children} sx={[BADGE_SX[tone], ...(Array.isArray(sx) ? sx : [sx])]} />;
}

/** Gradient initials / photo avatar. */
export function UserAvatar({ size = 42, src, children, sx, ...rest }: AvatarProps & { size?: number }) {
  return (
    <Avatar src={src || undefined} alt="" sx={[{ width: size, height: size, fontSize: Math.round(size / 3) }, ...(Array.isArray(sx) ? sx : [sx])]} {...rest}>
      {children}
    </Avatar>
  );
}

/** Small tinted square holding an icon (documents, notifications, info rows). */
export function IconTile({ children, color = 'var(--green-700)', bg = 'rgba(47,210,122,.14)', size = 36, radius = 10 }: {
  children: ReactNode; color?: string; bg?: string; size?: number; radius?: number;
}) {
  return (
    <Box aria-hidden sx={{ width: size, height: size, borderRadius: `${radius}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: bg, color }}>
      {children}
    </Box>
  );
}

const ROW_SX: SxProps<Theme> = {
  display: 'flex', alignItems: 'center', gap: 1.5, width: '100%',
  p: '12px 14px', mb: 1.25, color: 'inherit', textDecoration: 'none', textAlign: 'left', font: 'inherit',
  cursor: 'pointer', transition: 'transform .15s ease, box-shadow .2s ease',
  '&:hover': { boxShadow: 'var(--shadow-sm)', transform: 'translateY(-1px)' },
  '&:active': { transform: 'scale(.98)' },
  '&:focus-visible': { outline: '2px solid var(--green-700)', outlineOffset: 2 },
};

/** Tappable list row card (.client-row / .notif-row): a link when `href` is set, else a button. */
export function RowCard({ href, onClick, children, className, style, sx }: {
  href?: string; onClick?: () => void; children: ReactNode; className?: string; style?: React.CSSProperties; sx?: SxProps<Theme>;
}) {
  const component: ElementType = href ? Link : 'button';
  return (
    <Paper
      variant="glassMd"
      component={component}
      {...(href ? { href } : { type: 'button', onClick })}
      className={className}
      style={style}
      sx={[ROW_SX, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {children}
    </Paper>
  );
}

/** Previous / Next pager under admin tables. */
export function Pager({ page, totalPages, total, onChange }: { page: number; totalPages: number; total?: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, mt: 1.75, fontSize: 12.5, color: 'var(--ink-soft)' }}>
      <span>Page {page + 1} of {totalPages}{total != null ? ` · ${total} total` : ''}</span>
      <Stack direction="row" sx={{ gap: 1.25 }}>
        <Button variant="outlined" size="small" disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</Button>
        <Button variant="outlined" size="small" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Next</Button>
      </Stack>
    </Stack>
  );
}
