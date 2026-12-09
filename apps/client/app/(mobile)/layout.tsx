'use client';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Badge from '@mui/material/Badge';
import { HomeIcon, UsersIcon, PlusIcon, BellIcon, UserIcon } from '@/components/icons';
import { useAuth } from '@/lib/auth-context';
import { notificationsApi } from '@/lib/api';

// Short labels so every tab shows its name, even on small phones
const navItems = [
  { href: '/dashboard', icon: HomeIcon, label: 'Home' },
  { href: '/clients', icon: UsersIcon, label: 'Clients' },
  { href: '/clients/new', icon: PlusIcon, label: 'New Client', isAdd: true },
  { href: '/notifications', icon: BellIcon, label: 'Alerts', hasBadge: true },
  { href: '/profile', icon: UserIcon, label: 'Profile' },
];

// Route hooks below need a Suspense boundary for prerendering (cacheComponents)
export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <MobileShell>{children}</MobileShell>
    </Suspense>
  );
}

function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const allowed = user?.role === 'agent';
  const [unread, setUnread] = useState(0);

  // Unread count for the Alerts tab; refreshed on every page change
  useEffect(() => {
    if (!token || !allowed) return;
    notificationsApi.getUnreadCount(token).then((r) => setUnread(r.count)).catch(() => {});
  }, [token, allowed, pathname]);

  // Officer pages need an officer session
  useEffect(() => {
    if (ready && !allowed) router.replace('/');
  }, [ready, allowed, router]);

  // Keep the page in the tree (hidden) until the session is known, so nothing
  // shows before the redirect but Next can still validate the segment
  if (!ready || !allowed) return <div hidden>{children}</div>;

  const showNav = ['/dashboard', '/clients', '/notifications', '/profile'].some(
    (p) => pathname === p
  );

  return (
    <div className="mobile-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <main style={{ flex: 1, minWidth: 0, paddingBottom: showNav ? 'calc(76px + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }}>
        {children}
      </main>
      {showNav && (
        <nav className="tabbar" aria-label="Main">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const count = item.hasBadge ? unread : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`tab${active ? ' active' : ''}${item.isAdd ? ' tab-add' : ''}`}
                aria-current={active ? 'page' : undefined}
                aria-label={count ? `${item.label} (${count} unread)` : undefined}
              >
                <span className="tab-icon">
                  <Badge badgeContent={count} max={99} color="error" overlap="circular">
                    <item.icon size={22} />
                  </Badge>
                </span>
                <span className="tab-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
