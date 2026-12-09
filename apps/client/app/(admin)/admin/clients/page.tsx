'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi } from '@/lib/api';
import { formatDate, getInitials, money } from '@/lib/format';
import { errorMessage } from '@/lib/toast';
import type { Application, Page } from '@/lib/types';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { EmptyState, ErrorBox, Field, Loading, PageHeader, Pager, UserAvatar } from '@/components/ui';
import { SearchIcon } from '@/components/icons';

const PAGE_SIZE = 20;

/** Clients are investors whose application has been approved. */
export default function AdminClientsPage() {
  const { token } = useAuth();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(0);
  const [data, setData] = useState<Page<Application> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPageNumber(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!token) return;
    setError('');
    applicationsApi.getAllAdmin({ pageNumber, size: PAGE_SIZE, status: 'approved', search: query }, token)
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load clients')));
  }, [token, query, pageNumber]);

  const rows = data?.content;

  return (
    <div>
      <PageHeader title="All Clients" subtitle={<>
          Verified investors{data ? ` · ${data.totalElements} total` : ''}
        </>} />
      <Field
        type="search"
        icon={<SearchIcon />}
        placeholder="Search name, NIC, reference, mobile..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        htmlInput={{ 'aria-label': 'Search clients' }}
        sx={{ maxWidth: { sm: 360 }, mb: 2 }}
      />
      <ErrorBox>{error}</ErrorBox>
      <TableContainer component={Paper} variant="glass" className="admin-table-wrap">
        {!rows ? (!error && <Loading />) : rows.length === 0 ? <EmptyState>No verified clients found.</EmptyState> : (
          <Table>
            <TableHead>
              <TableRow>
                {['Client', 'Reference', 'Invested', 'Balance', 'Officer', 'Approved', ''].map(h => <TableCell key={h}>{h || <span className="sr-only">Actions</span>}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(c => (
                <TableRow key={c.id}>
                  <TableCell data-label="Client">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <UserAvatar size={32} sx={{ fontSize: 11 }}>{getInitials(c.fullName)}</UserAvatar>
                      <div>
                        <div className="clamp-2" title={c.fullName} style={{ fontWeight: 700 }}>{c.fullName}</div>
                        <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{c.mobileNumber}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell data-label="Reference" sx={{ color: 'var(--ink-soft)' }}>{c.referenceNumber}</TableCell>
                  <TableCell data-label="Invested" sx={{ fontWeight: 700 }}>{money(c.investment?.totalAmount)}</TableCell>
                  <TableCell data-label="Balance" sx={{ color: Number(c.investment?.balanceRemaining || 0) > 0 ? 'var(--orange-600)' : 'var(--ink-soft)', fontWeight: 700 }}>{money(c.investment?.balanceRemaining)}</TableCell>
                  <TableCell data-label="Officer" sx={{ color: 'var(--ink-soft)' }}>{c.officer ? `${c.officer.firstName} ${c.officer.lastName}` : '-'}</TableCell>
                  <TableCell data-label="Approved" sx={{ color: 'var(--ink-soft)' }}>{formatDate(c.approvedAt)}</TableCell>
                  <TableCell data-label="">
                    <Button variant="text" size="small" component={Link} href={`/admin/applications/${c.id}`} aria-label={`View ${c.fullName}`}>View</Button>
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
