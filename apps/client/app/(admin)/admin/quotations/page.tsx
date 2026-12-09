'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { quotationsApi } from '@/lib/api';
import { formatDate, isExpired, money } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import { DEFAULT_PAYOUT_RATES, type Page, type Quotation } from '@/lib/types';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import { Badge, EmptyState, ErrorBox, Field, Loading, PageHeader, Pager, PillTabs } from '@/components/ui';

const TABS: Record<string, Quotation['status'] | undefined> = {
  All: undefined,
  Pending: 'pending',
  Approved: 'approved',
  Rejected: 'rejected',
};

export default function AdminQuotationsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('Pending');
  const [pageNumber, setPageNumber] = useState(0);
  const [data, setData] = useState<Page<Quotation> | null>(null);
  const [error, setError] = useState('');
  const [rateInput, setRateInput] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setError('');
    quotationsApi.getAllAdmin({ pageNumber, size: 20, status: TABS[activeTab] }, token)
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load quotations')));
  }, [token, activeTab, pageNumber]);

  const replace = (q: Quotation) =>
    setData((d) => {
      if (!d) return d;
      // A reviewed quotation leaves a tab it no longer belongs to (e.g. Pending); the toast shows the result
      const filter = TABS[activeTab];
      if (filter && q.status !== filter) {
        return { ...d, content: d.content.filter((x) => x.id !== q.id), totalElements: Math.max(0, d.totalElements - 1) };
      }
      return { ...d, content: d.content.map((x) => (x.id === q.id ? q : x)) };
    });

  const approve = async (q: Quotation) => {
    if (!token) return;
    const typed = rateInput[q.id];
    // Empty input falls back to the payout type's default yearly rate
    const rate = typed ? parseFloat(typed) : q.payoutFrequency ? DEFAULT_PAYOUT_RATES[q.payoutFrequency] : NaN;
    if (!(rate >= 0 && rate <= 100)) {
      toast('Enter a rate between 0 and 100', 'error');
      return;
    }
    setBusyId(q.id);
    try {
      replace(await quotationsApi.approve(q.id, { ratePercentage: rate }, token));
      toast('Quotation approved');
    } catch (err) {
      toast(errorMessage(err, 'Could not approve'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (q: Quotation) => {
    if (!token) return;
    setBusyId(q.id);
    try {
      replace(await quotationsApi.reject(q.id, {}, token));
      toast('Quotation rejected');
    } catch (err) {
      toast(errorMessage(err, 'Could not reject'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const rows = data?.content;

  return (
    <div>
      <PageHeader title="Quotations" subtitle={<>Manage quotation requests and set rates for Sinhala clients</>} />

      <PillTabs
        label="Filter by status"
        value={activeTab}
        onChange={(t) => { setActiveTab(t); setPageNumber(0); }}
        items={Object.keys(TABS).map(t => ({ value: t, label: t }))}
        sx={{ mb: 2 }}
      />

      <ErrorBox>{error}</ErrorBox>

      <TableContainer component={Paper} variant="glass" className="admin-table-wrap">
        {!rows ? (!error && <Loading />) : rows.length === 0 ? <EmptyState>No quotations here.</EmptyState> : (
          <Table>
            <TableHead>
              <TableRow>
                {['Client', 'Officer', 'Category', 'Amount', 'Payout', 'Period', 'Valid Until', 'Rate', 'Maturity', 'Status', 'Actions'].map(h => <TableCell key={h}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(q => (
                <TableRow key={q.id}>
                  <TableCell data-label="Client">
                    <div className="clamp-2" title={q.clientName} style={{ fontWeight: 700 }}>{q.clientName || 'Unnamed'}</div>
                    {q.telephone && <div style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>{q.telephone}</div>}
                    {q.address && <div className="clamp-2" title={q.address} style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{q.address}</div>}
                    <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{formatDate(q.createdAt)}</div>
                  </TableCell>
                  <TableCell data-label="Officer" sx={{ color: 'var(--ink-soft)' }}>{q.createdBy ? `${q.createdBy.firstName} ${q.createdBy.lastName}` : '-'}</TableCell>
                  <TableCell data-label="Category">
                    <Badge tone={q.nationality === 'islam' ? 'verified' : 'pending'}>
                      {q.nationality === 'islam' ? 'Islam (Shariah)' : 'Sinhala'}
                    </Badge>
                  </TableCell>
                  <TableCell data-label="Amount" sx={{ fontWeight: 700 }}>{money(q.investmentAmount)}</TableCell>
                  <TableCell data-label="Payout" sx={{ color: 'var(--ink-soft)' }}>
                    {q.payoutFrequency === 'monthly' ? 'Monthly' : q.payoutFrequency === 'annually' ? 'Annually' : '-'}
                  </TableCell>
                  <TableCell data-label="Period" sx={{ color: 'var(--ink-soft)' }}>{q.periodValue} {q.periodUnit}</TableCell>
                  <TableCell data-label="Valid Until" sx={{ color: isExpired(q.validUntil) ? 'var(--red-600)' : 'var(--ink-soft)' }}>
                    <span>
                      {q.validUntil ? formatDate(q.validUntil) : '-'}
                      {isExpired(q.validUntil) && <span style={{ display: 'block', fontSize: 11, fontWeight: 700 }}>Expired</span>}
                    </span>
                  </TableCell>
                  <TableCell data-label="Rate">
                    {q.status === 'pending' ? (
                      <span style={{ color: 'var(--ink-soft)' }}>To set</span>
                    ) : q.ratePercentage != null ? (
                      <span style={{ fontWeight: 700, color: 'var(--green-700)' }}>{Number(q.ratePercentage)}%{q.payoutFrequency ? ' / yr' : ''}{q.nationality === 'islam' ? ' (Fixed)' : ''}</span>
                    ) : '-'}
                  </TableCell>
                  <TableCell data-label="Maturity" sx={{ fontWeight: 700 }}>{q.maturityValue != null ? money(q.maturityValue) : '-'}</TableCell>
                  <TableCell data-label="Status">
                    <Badge tone={q.status === 'approved' ? 'verified' : q.status === 'rejected' ? 'rejected' : 'pending'}>
                      {q.status === 'approved' ? 'Approved' : q.status === 'rejected' ? 'Rejected' : 'Pending'}
                    </Badge>
                  </TableCell>
                  <TableCell data-label="Actions">
                    {q.status === 'pending' ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', maxWidth: 190 }}>
                        <Field
                          type="number"
                          size="small"
                          htmlInput={{ min: 0, max: 100, step: '0.01', inputMode: 'decimal', 'aria-label': `Rate percentage for ${q.clientName || 'quotation'}` }}
                          placeholder={q.payoutFrequency ? `${DEFAULT_PAYOUT_RATES[q.payoutFrequency]}% (default)` : 'Rate %'}
                          value={rateInput[q.id] || ''}
                          onChange={e => setRateInput({ ...rateInput, [q.id]: e.target.value })}
                          sx={{ width: 132, '& .MuiOutlinedInput-input': { py: '8px', px: '10px', fontSize: 13 } }}
                        />
                        <Tooltip title={isExpired(q.validUntil) ? 'Quotation has expired' : ''}>
                          <span>
                            <Button variant="contained" size="small" onClick={() => approve(q)} loading={busyId === q.id} disabled={isExpired(q.validUntil)}>Approve</Button>
                          </span>
                        </Tooltip>
                        <Button variant="text" color="error" size="small" onClick={() => reject(q)} disabled={busyId === q.id}>Reject</Button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--ink-soft)' }}>Completed</span>
                    )}
                    <Button variant="text" size="small" href={`/quotations/${q.id}/document`} aria-label={`View quotation PDF for ${q.clientName || 'client'}`} sx={{ mt: 0.5, display: 'flex', width: 'fit-content' }}>PDF</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      {data && <Pager page={pageNumber} totalPages={data.totalPages} onChange={setPageNumber} />}
    </div>
  );
}
