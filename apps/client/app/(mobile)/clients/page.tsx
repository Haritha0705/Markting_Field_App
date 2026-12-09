'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi } from '@/lib/api';
import { getInitials, money, statusBadge } from '@/lib/format';
import { errorMessage } from '@/lib/toast';
import type { Application } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import { Badge, EmptyState, ErrorBox, Field, Loading, MobileHeader, PillTabs, RowCard, UserAvatar } from '@/components/ui';
import { SearchIcon } from '@/components/icons';

const TABS: { label: string; status?: string }[] = [
  { label: 'All' },
  { label: 'Drafts', status: 'draft' },
  { label: 'Pending', status: 'submitted,pending_approval' },
  { label: 'Verified', status: 'approved' },
  { label: 'Rejected', status: 'rejected' },
];
const PAGE_SIZE = 20;

export default function ClientsListPage() {
  const { token } = useAuth();
  const [clients, setClients] = useState<Application[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  // Wait for typing to pause before searching
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!token) return;
    setClients(null);
    setError('');
    applicationsApi
      .getAll({ pageNumber: 0, size: PAGE_SIZE, status: activeTab.status, search: query }, token)
      .then((r) => { setClients(r.content); setTotal(r.totalElements); setPage(0); })
      .catch((err) => { setClients([]); setError(errorMessage(err, 'Could not load clients')); });
  }, [token, activeTab, query]);

  const loadMore = async () => {
    if (!token) return;
    setLoadingMore(true);
    try {
      const r = await applicationsApi.getAll(
        { pageNumber: page + 1, size: PAGE_SIZE, status: activeTab.status, search: query },
        token,
      );
      setClients((prev) => [...(prev || []), ...r.content]);
      setPage(page + 1);
    } catch (err) {
      setError(errorMessage(err, 'Could not load more clients'));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <MobileHeader title="Clients List" />
      <Box sx={{ p: '6px 20px 0' }}>
        <Field
          type="search"
          icon={<SearchIcon />}
          placeholder="Search name, NIC, reference..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          htmlInput={{ 'aria-label': 'Search clients' }}
        />
        <PillTabs
          label="Filter clients by status"
          value={activeTab.label}
          onChange={(v) => setActiveTab(TABS.find((t) => t.label === v) ?? TABS[0])}
          items={TABS.map((t) => ({ value: t.label, label: `${t.label}${activeTab.label === t.label && clients ? ` (${total})` : ''}` }))}
          sx={{ m: '16px 0 14px' }}
        />
      </Box>
      <div className="row-list" style={{ flex: 1, overflowY: 'auto', padding: '0 20px 22px', alignContent: 'start' }}>
        <ErrorBox>{error}</ErrorBox>
        {clients === null ? (
          <Loading />
        ) : clients.length === 0 ? (
          !error && (
            <Paper variant="glassMd" sx={{ gridColumn: '1 / -1' }}>
              <EmptyState>{query ? `No clients match "${query}".` : 'No clients in this list yet.'}</EmptyState>
            </Paper>
          )
        ) : (
          clients.map((c, i) => {
            const badge = statusBadge(c.status);
            return (
              <RowCard key={c.id} href={c.status === 'draft' ? `/clients/new?id=${c.id}` : `/clients/${c.id}`} className="stagger-item" style={{ animationDelay: `${Math.min(i, 10) * 0.05}s` }}>
                <UserAvatar size={42} sx={{ fontSize: 14 }}>{getInitials(c.fullName)}</UserAvatar>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="clamp-2" style={{ fontSize: 14.5, fontWeight: 700 }}>{c.fullName}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
                    {c.investment?.paymentType === 'part' && Number(c.investment.balanceRemaining) > 0
                      ? `Part Payment · Balance ${money(c.investment.balanceRemaining)}`
                      : c.referenceNumber}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 5, fontWeight: 600 }}>
                    {money(c.investment?.totalAmount)}
                  </div>
                </div>
              </RowCard>
            );
          })
        )}
        {clients && clients.length < total && (
          <Button variant="outlined" fullWidth onClick={loadMore} loading={loadingMore} sx={{ gridColumn: '1 / -1' }}>
            Load more
          </Button>
        )}
      </div>
    </>
  );
}
