'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { notificationsApi } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { AppNotification } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import { EmptyState, ErrorBox, IconTile, Loading, MobileHeader, PillTabs, RowCard } from '@/components/ui';
import { CheckCircleIcon, ClockIcon, FileIcon, CardIcon, InfoIcon, PercentIcon } from '@/components/icons';

type Tone = 'green' | 'orange' | 'red' | 'blue' | 'grey';

const TYPE_STYLE: Record<string, { tone: Tone; icon: typeof InfoIcon }> = {
  client_verified: { tone: 'green', icon: CheckCircleIcon },
  application_approved: { tone: 'green', icon: CheckCircleIcon },
  application_rejected: { tone: 'red', icon: InfoIcon },
  upcoming_claim: { tone: 'orange', icon: ClockIcon },
  document_uploaded: { tone: 'blue', icon: FileIcon },
  payment_received: { tone: 'green', icon: CardIcon },
  quotation_approved: { tone: 'green', icon: PercentIcon },
  quotation_rejected: { tone: 'red', icon: PercentIcon },
  system_update: { tone: 'grey', icon: InfoIcon },
};

const bgMap: Record<Tone, string> = {
  green: 'rgba(47,210,122,.14)',
  orange: 'var(--orange-tint)',
  red: 'rgba(255,107,94,.14)',
  blue: 'rgba(110,160,255,.16)',
  grey: 'rgba(255,255,255,.08)',
};

const colorMap: Record<Tone, string> = {
  green: 'var(--green-700)',
  orange: 'var(--orange-600)',
  red: 'var(--red-600)',
  blue: '#8DB8FF',
  grey: 'var(--ink-soft)',
};

export default function NotificationsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [activeTab, setActiveTab] = useState<'All' | 'Unread'>('All');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    notificationsApi.getAll(token)
      .then(setNotifications)
      .catch((err) => { setNotifications([]); setError(errorMessage(err, 'Could not load notifications')); });
  }, [token]);

  const open = async (n: AppNotification) => {
    if (!token) return;
    if (!n.isRead) {
      setNotifications(prev => prev?.map(x => x.id === n.id ? { ...x, isRead: true } : x) ?? null);
      notificationsApi.markAsRead(n.id, token).catch(() => {});
    }
    // Application notifications open the client; quotation ones the quotation list
    if (n.referenceId && n.type.startsWith('quotation')) router.push(`/quotation?id=${n.referenceId}`);
    else if (n.referenceId && n.type !== 'system_update') router.push(`/clients/${n.referenceId}`);
  };

  const markAll = async () => {
    if (!token) return;
    try {
      await notificationsApi.markAllAsRead(token);
      setNotifications(prev => prev?.map(x => ({ ...x, isRead: true })) ?? null);
      toast('All notifications marked as read');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const list = notifications || [];
  const filtered = activeTab === 'Unread' ? list.filter(n => !n.isRead) : list;
  const unreadCount = list.filter(n => !n.isRead).length;

  return (
    <>
      <MobileHeader title="Notifications">
        {unreadCount > 0 && <Button variant="text" onClick={markAll}>Mark all read</Button>}
      </MobileHeader>
      <Box sx={{ px: 2.5 }}>
        <PillTabs
          label="Filter notifications"
          value={activeTab}
          onChange={setActiveTab}
          sx={{ m: '10px 0 14px' }}
          items={[
            { value: 'All', label: 'All' },
            {
              value: 'Unread',
              label: (
                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                  Unread
                  {unreadCount > 0 && (
                    <Chip label={unreadCount} aria-label={`${unreadCount} unread`} sx={{ background: 'var(--red-600)', color: '#fff', fontSize: 10, '& .MuiChip-label': { p: '1px 6px' } }} />
                  )}
                </Box>
              ),
            },
          ]}
        />
      </Box>
      <div className="row-list" style={{ flex: 1, overflowY: 'auto', padding: '0 20px 22px', alignContent: 'start' }}>
        <ErrorBox>{error}</ErrorBox>
        {notifications === null ? <Loading /> : filtered.length === 0 ? (
          !error && <Paper variant="glassMd" sx={{ gridColumn: '1 / -1' }}><EmptyState>{activeTab === 'Unread' ? 'You are all caught up.' : 'No notifications yet.'}</EmptyState></Paper>
        ) : filtered.map((n, i) => {
          const style = TYPE_STYLE[n.type] || TYPE_STYLE.system_update;
          const Icon = style.icon;
          return (
            <RowCard key={n.id} onClick={() => open(n)} className="stagger-item" style={{ animationDelay: `${Math.min(i, 10) * 0.05}s` }}
              sx={{ alignItems: 'flex-start', p: '13px 14px' }}>
              <IconTile size={38} radius={11} bg={bgMap[style.tone]} color={colorMap[style.tone]}>
                <Icon size={18} />
              </IconTile>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: n.isRead ? 600 : 800, color: n.isRead ? 'var(--ink-soft)' : 'var(--ink)' }}>
                  {!n.isRead && <span className="sr-only">Unread: </span>}{n.title}
                </div>
                {n.description && <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2, lineHeight: 1.4 }}>{n.description}</div>}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--ink-soft)', flexShrink: 0, whiteSpace: 'nowrap' }}>{timeAgo(n.createdAt)}</div>
            </RowCard>
          );
        })}
      </div>
    </>
  );
}
