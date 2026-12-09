'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { auditApi } from '@/lib/api';
import { formatDateTime, money } from '@/lib/format';
import { errorMessage } from '@/lib/toast';
import type { AuditLog, Page } from '@/lib/types';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { Badge, type BadgeTone, EmptyState, ErrorBox, Loading, PageHeader, Pager, PillTabs } from '@/components/ui';


const ACTIONS: Record<string, { label: string; tone: BadgeTone }> = {
  'quotation.created': { label: 'Quotation created', tone: 'pending' },
  'quotation.approved': { label: 'Quotation approved', tone: 'verified' },
  'quotation.rejected': { label: 'Quotation rejected', tone: 'rejected' },
};

const FILTERS: Record<string, string | undefined> = {
  All: undefined,
  Created: 'quotation.created',
  Approved: 'quotation.approved',
  Rejected: 'quotation.rejected',
};

/** Short, readable summary of the details stored with an entry. */
function describe(d?: Record<string, unknown> | null) {
  if (!d) return '-';
  const parts: string[] = [];
  if (d.clientName) parts.push(String(d.clientName));
  if (d.telephone) parts.push(String(d.telephone));
  if (d.investmentAmount != null) parts.push(money(d.investmentAmount as number));
  if (d.payoutFrequency) parts.push(d.payoutFrequency === 'monthly' ? 'Monthly payout' : 'Annual payout');
  if (d.ratePercentage != null) parts.push(`${d.ratePercentage}% rate`);
  if (d.validUntil) parts.push(`valid until ${d.validUntil}`);
  if (d.adminNotes) parts.push(`Note: ${d.adminNotes}`);
  return parts.join(' · ') || '-';
}

export default function AdminAuditLogsPage() {
  const { token } = useAuth();
  const [filter, setFilter] = useState('All');
  const [pageNumber, setPageNumber] = useState(0);
  const [data, setData] = useState<Page<AuditLog> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    setError('');
    setData(null);
    auditApi.getAll({ pageNumber, size: 25, action: FILTERS[filter] }, token)
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load audit logs')));
  }, [token, filter, pageNumber]);

  const rows = data?.content;

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle={<>Who created, approved or rejected each quotation, and when</>} />

      <PillTabs
        label="Filter by status"
        value={filter}
        onChange={(t) => { setFilter(t); setPageNumber(0); }}
        items={Object.keys(FILTERS).map(t => ({ value: t, label: t }))}
        sx={{ mb: 2 }}
      />

      <ErrorBox>{error}</ErrorBox>

      <TableContainer component={Paper} variant="glass" className="admin-table-wrap">
        {!rows ? (!error && <Loading />) : rows.length === 0 ? <EmptyState>No activity recorded yet.</EmptyState> : (
          <Table>
            <TableHead>
              <TableRow>
                {['Time', 'Action', 'User', 'Details'].map(h => <TableCell key={h}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(log => {
                const a = ACTIONS[log.action] ?? { label: log.action, tone: 'pending' as BadgeTone };
                return (
                  <TableRow key={log.id}>
                    <TableCell data-label="Time" sx={{ whiteSpace: 'nowrap', color: 'var(--ink-soft)' }}>{formatDateTime(log.createdAt)}</TableCell>
                    <TableCell data-label="Action"><Badge tone={a.tone}>{a.label}</Badge></TableCell>
                    <TableCell data-label="User">
                      <div style={{ fontWeight: 700 }}>{log.actor ? `${log.actor.firstName} ${log.actor.lastName}` : 'System'}</div>
                      {log.actor?.email && <div style={{ fontSize: 11, color: 'var(--ink-soft)', overflowWrap: 'anywhere' }}>{log.actor.email}</div>}
                    </TableCell>
                    <TableCell data-label="Details" sx={{ color: 'var(--ink-soft)', whiteSpace: 'normal !important', minWidth: 240 }}>{describe(log.details)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      {data && <Pager page={pageNumber} totalPages={data.totalPages} onChange={setPageNumber} />}
    </div>
  );
}
