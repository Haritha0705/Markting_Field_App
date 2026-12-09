'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi, auditApi, notificationsApi } from '@/lib/api';
import { formatDate, getInitials, money, statusBadge, timeAgo } from '@/lib/format';
import { errorMessage } from '@/lib/toast';
import type { AdminStats, Application } from '@/lib/types';

/** One line in Recent Activity: an admin notification or an audit-log entry. */
type ActivityItem = { id: string; title: string; description?: string; createdAt: string; href?: string; unreadId?: string };

const AUDIT_LABELS: Record<string, string> = {
  'quotation.created': 'Quotation created',
  'quotation.approved': 'Quotation approved',
  'quotation.rejected': 'Quotation rejected',
};
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Box from '@mui/material/Box';
import { Badge, EmptyState, ErrorBox, Loading, PageHeader, SectionTitle, UserAvatar } from '@/components/ui';
import {
  UsersIcon, UserIcon, FileIcon, CheckCircleIcon, ClockIcon, ArrowRightIcon, CardIcon, PercentIcon,
} from '@/components/icons';

function AnimatedCount({ target }: { target: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const duration = 700;
    const startTime = Date.now();
    let frame = 0;
    const step = () => {
      const progress = Math.min((Date.now() - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <>{count.toLocaleString()}</>;
}


export default function AdminDashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentApps, setRecentApps] = useState<Application[] | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    Promise.all([
      applicationsApi.getAdminStats(token),
      applicationsApi.getAllAdmin({ pageNumber: 0, size: 8, status: 'submitted,pending_approval,approved,rejected' }, token),
    ])
      .then(([s, r]) => { setStats(s); setRecentApps(r.content); })
      .catch((err) => { setRecentApps([]); setError(errorMessage(err, 'Could not load dashboard')); });
    // Notifications cover applications; the audit log covers quotations. Show the newest of both.
    Promise.all([
      notificationsApi.getAll(token).catch(() => []),
      auditApi.getAll({ pageNumber: 0, size: 6 }, token).then((p) => p.content).catch(() => []),
    ]).then(([notes, logs]) => {
      const items: ActivityItem[] = [
        ...notes.map((n) => ({
          id: `n-${n.id}`, title: n.title, description: n.description, createdAt: n.createdAt,
          href: n.referenceId ? `/admin/applications/${n.referenceId}` : undefined,
          unreadId: n.isRead ? undefined : n.id,
        })),
        ...logs.map((l) => ({
          id: `a-${l.id}`, title: AUDIT_LABELS[l.action] ?? l.action,
          description: [l.details?.clientName, l.actor ? `by ${[l.actor.firstName, l.actor.lastName].filter(Boolean).join(' ')}` : '']
            .filter(Boolean).join(' · ') || undefined,
          createdAt: l.createdAt, href: '/admin/quotations',
        })),
      ];
      items.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      setActivity(items.slice(0, 6));
    });
  }, [token]);

  const statCards = [
    { label: 'Total Clients', value: stats?.total ?? 0, icon: UsersIcon, color: '#22BF69', bg: 'rgba(47,210,122,.14)', href: '/admin/applications' },
    { label: 'Pending Approval', value: stats?.pending ?? 0, icon: ClockIcon, color: 'var(--orange-600)', bg: 'var(--orange-tint)', href: '/admin/applications?tab=Pending' },
    { label: 'Verified', value: stats?.verified ?? 0, icon: CheckCircleIcon, color: 'var(--green-700)', bg: 'rgba(47,210,122,.14)', href: '/admin/clients' },
    { label: 'Rejected', value: stats?.rejected ?? 0, icon: FileIcon, color: 'var(--red-600)', bg: 'rgba(255,107,94,.14)', href: '/admin/applications?tab=Rejected' },
    { label: 'Pending Quotations', value: stats?.pendingQuotations ?? 0, icon: PercentIcon, color: 'var(--orange-600)', bg: 'var(--orange-tint)', href: '/admin/quotations' },
    { label: 'Active Officers', value: stats?.activeOfficers ?? 0, icon: UserIcon, color: '#8DB8FF', bg: 'rgba(110,160,255,.16)', href: '/admin/officers' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={<>Welcome back! Here&apos;s your company overview.</>} />

      <ErrorBox>{error}</ErrorBox>

      {/* Stat Cards */}
      <div className="admin-stat-grid" style={{ marginBottom: 16 }}>
        {statCards.map((s, i) => (
          <Paper key={s.label} variant="glass" component={Link} href={s.href} className="stagger-item" style={{ animationDelay: `${i * 0.07}s` }}
            sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0, textDecoration: 'none', color: 'inherit', transition: 'transform .15s ease, border-color .2s ease', '&:hover': { borderColor: 'var(--green-500)', transform: 'translateY(-2px)' }, '&:focus-visible': { outline: '2px solid var(--green-700)', outlineOffset: 2 } }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                <s.icon size={20} />
              </div>
              <ArrowRightIcon size={14} />
            </div>
            <Box sx={{ fontSize: { xs: 24, md: 28 }, fontWeight: 800, letterSpacing: -1 }}><AnimatedCount target={s.value} /></Box>
            <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 600, marginTop: 4 }}>{s.label}</div>
          </Paper>
        ))}
      </div>

      <Paper variant="glass" sx={{ p: 2.5, mb: 3.5, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(47,210,122,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--green-700)' }}><CardIcon size={20} /></div>
          <div>
            <Box sx={{ fontSize: { xs: 19, md: 22 }, fontWeight: 800 }}>{money(stats?.totalInvestment)}</Box>
            <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 600 }}>Verified investments</div>
          </div>
        </div>
        <div>
          <Box sx={{ fontSize: { xs: 19, md: 22 }, fontWeight: 800 }}>{money(stats?.totalCollected)}</Box>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 600 }}>Collected so far</div>
        </div>
      </Paper>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        {/* Recent Applications */}
        <Box sx={{ flex: { xs: '1 1 100%', lg: '2 1 520px' }, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <SectionTitle sx={{ fontSize: 17 }}>Recent Applications</SectionTitle>
            <Button variant="text" component={Link} href="/admin/applications">View All</Button>
          </div>

          <TableContainer component={Paper} variant="glass" className="admin-table-wrap">
            {recentApps === null ? <Loading /> : recentApps.length === 0 ? <EmptyState>No submitted applications yet.</EmptyState> : (
              <Table>
                <TableHead>
                  <TableRow>
                    {['Client', 'Reference', 'Submitted', 'Status', 'Action'].map(h => <TableCell key={h}>{h}</TableCell>)}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentApps.map((a) => {
                    const b = statusBadge(a.status);
                    return (
                      <TableRow key={a.id}>
                        <TableCell data-label="Client">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <UserAvatar size={32} sx={{ fontSize: 11 }}>{getInitials(a.fullName)}</UserAvatar>
                            <span className="clamp-2" title={a.fullName} style={{ fontWeight: 700 }}>{a.fullName}</span>
                          </div>
                        </TableCell>
                        <TableCell data-label="Reference" sx={{ color: 'var(--ink-soft)' }}>{a.referenceNumber}</TableCell>
                        <TableCell data-label="Submitted" sx={{ color: 'var(--ink-soft)' }}>{formatDate(a.submittedAt || a.createdAt)}</TableCell>
                        <TableCell data-label="Status"><Badge tone={b.tone}>{b.label}</Badge></TableCell>
                        <TableCell data-label="Action">
                          <Button variant="text" size="small" component={Link} href={`/admin/applications/${a.id}`}>Review</Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        </Box>

        {/* Activity */}
        <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
          <SectionTitle sx={{ fontSize: 17, mb: 1.75 }}>Recent Activity</SectionTitle>
          <Paper variant="glass" sx={{ p: '6px 18px' }}>
            {activity.length === 0 ? <EmptyState>No activity yet.</EmptyState> : activity.map((n) => {
              const inner = (
                <>
                  <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', gap: 6, alignItems: 'center' }}>
                    {n.unreadId && <span aria-label="Unread" role="img" style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--green-700)', flexShrink: 0 }} />}
                    {n.title}
                  </div>
                  {n.description && <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>{n.description}</div>}
                  <div style={{ fontSize: 10.5, color: 'var(--ink-soft)', marginTop: 3 }}>{timeAgo(n.createdAt)}</div>
                </>
              );
              const style = { display: 'block', padding: '12px 0', borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'inherit', borderRadius: 4 };
              return n.href ? (
                <Link key={n.id} href={n.href} style={style}
                  onClick={() => token && n.unreadId && notificationsApi.markAsRead(n.unreadId, token).catch(() => {})}>{inner}</Link>
              ) : <div key={n.id} style={style}>{inner}</div>;
            })}
          </Paper>
        </Box>
      </div>
    </div>
  );
}
