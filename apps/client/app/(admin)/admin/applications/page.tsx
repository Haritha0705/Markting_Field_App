'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi } from '@/lib/api';
import { formatDate, getInitials, money, statusBadge } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { Application, Page } from '@/lib/types';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { Badge, EmptyState, ErrorBox, Field, Loading, PageHeader, Pager, PillTabs, UserAvatar } from '@/components/ui';
import { SearchIcon } from '@/components/icons';

const TABS: Record<string, string | undefined> = {
  All: undefined,
  Pending: 'submitted,pending_approval',
  Approved: 'approved',
  Rejected: 'rejected',
  Drafts: 'draft',
};
const PAGE_SIZE = 15;

export default function AdminApplicationsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ApplicationsList />
    </Suspense>
  );
}

function ApplicationsList() {
  const { token } = useAuth();
  const toast = useToast();
  const initialTab = useSearchParams().get('tab');
  const [activeTab, setActiveTab] = useState(initialTab && initialTab in TABS ? initialTab : 'All');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(0);
  const [data, setData] = useState<Page<Application> | null>(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<Application | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPageNumber(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!token) return;
    setError('');
    applicationsApi
      .getAllAdmin({ pageNumber, size: PAGE_SIZE, status: TABS[activeTab], search: query }, token)
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load applications')));
  }, [token, activeTab, query, pageNumber, reload]);

  const approve = async (a: Application) => {
    if (!token) return;
    setBusyId(a.id);
    try {
      await applicationsApi.approve(a.id, token);
      toast(`${a.fullName} approved`);
      setConfirming(null);
      setReload((r) => r + 1);
    } catch (err) {
      toast(errorMessage(err, 'Could not approve'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const apps = data?.content;

  return (
    <div>
      <PageHeader title="Applications" subtitle={<>Review and manage client applications</>} />

      <Field
        type="search"
        icon={<SearchIcon />}
        placeholder="Search name, NIC, reference, mobile..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        htmlInput={{ 'aria-label': 'Search applications' }}
        sx={{ maxWidth: { sm: 360 }, mb: 2 }}
      />

      <PillTabs
        label="Filter by status"
        value={activeTab}
        onChange={(t) => { setActiveTab(t); setPageNumber(0); }}
        items={Object.keys(TABS).map(t => ({ value: t, label: t }))}
        sx={{ mb: 2 }}
      />

      <ErrorBox>{error}</ErrorBox>

      <TableContainer component={Paper} variant="glass" className="admin-table-wrap">
        {!apps ? (!error && <Loading />) : apps.length === 0 ? <EmptyState>No applications found.</EmptyState> : (
          <Table>
            <TableHead>
              <TableRow>
                {['Client', 'Reference', 'Amount', 'Officer', 'Date', 'Status', 'Actions'].map(h => <TableCell key={h}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {apps.map(a => {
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
                    <TableCell data-label="Amount" sx={{ fontWeight: 700 }}>{money(a.investment?.totalAmount)}</TableCell>
                    <TableCell data-label="Officer" sx={{ color: 'var(--ink-soft)' }}>{a.officer ? `${a.officer.firstName} ${a.officer.lastName}` : '-'}</TableCell>
                    <TableCell data-label="Date" sx={{ color: 'var(--ink-soft)' }}>{formatDate(a.submittedAt || a.createdAt)}</TableCell>
                    <TableCell data-label="Status"><Badge tone={b.tone}>{a.status === 'approved' ? 'Approved' : b.label}</Badge></TableCell>
                    <TableCell data-label="Actions">
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <Button variant="text" size="small" component={Link} href={`/admin/applications/${a.id}`}>Review</Button>
                        {a.status === 'pending_approval' && (
                          <Button variant="text" size="small" onClick={() => setConfirming(a)} disabled={busyId === a.id}>
                            Approve
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      {data && <Pager page={pageNumber} totalPages={data.totalPages} total={data.totalElements} onChange={setPageNumber} />}

      <Dialog open={!!confirming} onClose={() => !busyId && setConfirming(null)} aria-labelledby="approve-title" maxWidth="xs">
        <DialogTitle id="approve-title">Approve application?</DialogTitle>
        <DialogContent sx={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
          {confirming && <>Approve <strong style={{ color: 'var(--ink)' }}>{confirming.fullName}</strong> ({confirming.referenceNumber}) for {money(confirming.investment?.totalAmount)}? The officer is notified.</>}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" size="small" onClick={() => setConfirming(null)} disabled={!!busyId}>Cancel</Button>
          <Button variant="contained" size="small" onClick={() => confirming && approve(confirming)} loading={!!busyId}>Approve</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
