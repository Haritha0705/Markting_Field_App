'use client';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import {
  HomeIcon, UsersIcon, FileIcon, SettingsIcon, LogoutIcon, MenuIcon, UserIcon, PercentIcon, ClockIcon,
} from '@/components/icons';
import { useAuth } from '@/lib/auth-context';
import { BrandLogo } from '@/components/brand-logo';
import { UserAvatar } from '@/components/ui';

const sidebarItems = [
  { href: '/admin/dashboard', icon: HomeIcon, label: 'Dashboard' },
  { href: '/admin/applications', icon: FileIcon, label: 'Applications' },
  { href: '/admin/quotations', icon: PercentIcon, label: 'Quotations' },
  { href: '/admin/clients', icon: UsersIcon, label: 'Clients' },
  { href: '/admin/officers', icon: UserIcon, label: 'Officers' },
  { href: '/admin/audit-logs', icon: ClockIcon, label: 'Audit Logs' },
  { href: '/admin/settings', icon: SettingsIcon, label: 'Settings' },
];

const DRAWER_WIDTH = { md: 220, lg: 260 };

// Route hooks below need a Suspense boundary for prerendering (cacheComponents)
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isAdmin, ready } = useAuth();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (ready && !isAdmin) router.replace('/admin/login');
  }, [ready, isAdmin, router]);

  // Close the mobile menu after navigating
  useEffect(() => { setMobileMenuOpen(false); }, [pathname]);

  const handleLogout = () => { logout(); router.push('/admin/login'); };

  // Keep the page in the tree (hidden) until the session is known, so nothing
  // shows before the redirect but Next can still validate the segment
  if (!ready || !isAdmin) return <div hidden>{children}</div>;

  const sidebar = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', py: 2.5 }}>
      {/* Logo */}
      <Box sx={{ px: 2.5, pt: 0.75, pb: 2.75, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <BrandLogo size={36} radius={11} />
        <Box sx={{ flex: 1 }}>
          <Box sx={{ fontSize: 15, fontWeight: 800 }}>PGG Admin</Box>
          <Box sx={{ fontSize: 10, color: 'var(--ink-faint)', fontWeight: 600 }}>Head Office</Box>
        </Box>
      </Box>

      {/* Nav Items */}
      <List component="nav" aria-label="Admin" sx={{ flex: 1, px: 1.25, py: 0 }}>
        {sidebarItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              sx={{
                gap: 1.5, px: 1.75, py: 1.375, mb: 0.375, borderRadius: '12px',
                color: 'var(--ink-soft)', transition: 'background .2s ease, color .2s ease',
                '&.Mui-selected, &.Mui-selected:hover': { background: 'rgba(47,210,122,.14)', color: 'var(--green-700)' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}><item.icon size={18} /></ListItemIcon>
              <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontSize: 13.5, fontWeight: 700 } } }} sx={{ my: 0 }} />
            </ListItemButton>
          );
        })}
      </List>

      {/* User */}
      <Box sx={{ p: 1.75, borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <UserAvatar size={34} sx={{ fontSize: 12 }}>{user?.firstName?.[0] || 'A'}</UserAvatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.firstName || 'Admin'} {user?.lastName || ''}
          </Box>
          <Box sx={{ fontSize: 10.5, color: 'var(--ink-faint)' }}>{user?.role === 'superAdmin' ? 'Super Administrator' : 'Administrator'}</Box>
        </Box>
        <Tooltip title="Log out">
          <IconButton size="small" onClick={handleLogout} aria-label="Log out"><LogoutIcon size={14} /></IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  const paperSx = { width: { xs: 260, ...DRAWER_WIDTH }, borderRight: '1px solid var(--edge)' };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar: permanent on laptops/desktops, slide-in drawer on phones/tablets */}
      <Box component="aside" sx={{ width: DRAWER_WIDTH, flexShrink: 0, display: { xs: 'none', md: 'block' } }}>
        <Drawer variant="permanent" open slotProps={{ paper: { sx: paperSx } }}>{sidebar}</Drawer>
      </Box>
      <Drawer
        variant="temporary"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        sx={{ display: { xs: 'block', md: 'none' } }}
        slotProps={{ paper: { sx: { ...paperSx, maxWidth: '85vw' } } }}
      >
        {sidebar}
      </Drawer>

      {/* Main Content */}
      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 2.5, lg: 3, xl: '32px 40px' } }}>
        {/* Mobile header */}
        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1.5, mb: 2 }}>
          <IconButton onClick={() => setMobileMenuOpen(true)} aria-label="Open menu" aria-expanded={mobileMenuOpen}><MenuIcon /></IconButton>
          <BrandLogo size={30} radius={9} />
          <Box component="span" sx={{ fontSize: 18, fontWeight: 800 }}>PGG Admin</Box>
        </Box>
        <Box sx={{ maxWidth: 1600, mx: 'auto' }}>{children}</Box>
      </Box>
    </Box>
  );
}
