'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi, fileUrl } from '@/lib/api';
import { formatDate, money, statusBadge } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { Application } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Paper from '@mui/material/Paper';
import { BackButton, Badge, EmptyState, ErrorBox, Field, IconTile, InfoRow, InfoStrip, Loading } from '@/components/ui';
import { UserIcon, CardIcon, PhoneIcon, MailIcon, PinIcon, CheckCircleIcon, FileIcon, CalendarIcon } from '@/components/icons';

export default function AdminApplicationDetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ApplicationReview />
    </Suspense>
  );
}

function ApplicationReview() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const toast = useToast();
  const [app, setApp] = useState<Application | null>(null);
  const [error, setError] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    applicationsApi.getById(id, token).then(setApp).catch((err) => setError(errorMessage(err, 'Could not load application')));
  }, [token, id]);

  const approve = async () => {
    if (!token || !app) return;
    setBusy('approve');
    setActionError('');
    try {
      setApp(await applicationsApi.approve(app.id, token));
      toast('Application approved');
    } catch (err) {
      setActionError(errorMessage(err, 'Could not approve'));
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    if (!token || !app) return;
    if (!rejectionReason.trim()) { setActionError('Enter a rejection reason'); return; }
    setBusy('reject');
    setActionError('');
    try {
      setApp(await applicationsApi.reject(app.id, rejectionReason.trim(), token));
      setShowReject(false);
      toast('Application rejected');
    } catch (err) {
      setActionError(errorMessage(err, 'Could not reject'));
    } finally {
      setBusy(null);
    }
  };

  if (!app) {
    return (
      <div>
        <Box sx={{ mb: 2 }}><BackButton onClick={() => router.back()} /></Box>
        {error ? <ErrorBox>{error}</ErrorBox> : <Loading />}
      </div>
    );
  }

  const b = statusBadge(app.status);
  const inv = app.investment;
  const docs = (app.documents || []).filter(d => d.status !== 'not_applicable');
  const optional = ['bank_confirmation', 'source_of_funds', 'land_allocation'];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <BackButton onClick={() => router.back()} />
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 style={{ fontSize: 20, fontWeight: 800 }}>Application Review</h1>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
            {app.referenceNumber} · {app.submittedAt ? `Submitted ${formatDate(app.submittedAt)}` : 'Not submitted'}
            {app.officer && ` · Officer ${app.officer.firstName} ${app.officer.lastName}`}
          </div>
        </div>
        <Badge tone={b.tone} sx={{ alignSelf: 'center' }}>{app.status === 'pending_approval' ? 'Pending Approval' : b.label}</Badge>
      </div>

      {app.status === 'rejected' && app.rejectionReason && <ErrorBox>Rejected: {app.rejectionReason}</ErrorBox>}
      {app.status === 'approved' && (
        <InfoStrip>
          <span>Approved {formatDate(app.approvedAt)}{app.approvedBy ? ` by ${app.approvedBy.firstName} ${app.approvedBy.lastName}` : ''}</span>
        </InfoStrip>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Personal Info */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>Personal Information</h2>
          {[
            { icon: UserIcon, label: `Full Name · ${app.investorType}`, value: app.fullName },
            { icon: CardIcon, label: 'NIC / Passport', value: app.nicPassport },
            { icon: CalendarIcon, label: 'Date of Birth', value: app.dateOfBirth ? formatDate(app.dateOfBirth) : '' },
            { icon: PhoneIcon, label: 'Mobile', value: app.mobileNumber },
            { icon: MailIcon, label: app.emailVerified ? 'Email · Verified' : 'Email · not verified', value: app.emailAddress },
            { icon: PinIcon, label: 'Address', value: app.residentialAddress },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
              <IconTile size={30} radius={8}><item.icon size={14} /></IconTile>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10.5, color: 'var(--ink-soft)' }}>{item.label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 1, overflowWrap: 'anywhere' }}>{item.value || '-'}</div>
              </div>
            </div>
          ))}
          <InfoRow label="Nationality" value={app.nationality === 'islam' ? 'Islam' : 'Sinhala'} />
          <InfoRow label="Occupation" value={app.occupation} />
          <InfoRow label="Branch" value={app.branch?.name || 'Head Office'} />
          <InfoRow label="Officer Name" value={app.officerName || (app.officer ? `${app.officer.firstName} ${app.officer.lastName}` : '')} />
          <InfoRow label="Regional Manager" value={app.regionalManagerName} />
        </Paper>

        {/* Investment */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>Investment & Banking</h2>
          <InfoRow label="Asset Category" value={inv?.assetCategory} />
          <InfoRow label="Location" value={inv?.projectLocation} />
          <InfoRow label="Package / Plot" value={inv?.packagePlotSize} />
          <InfoRow label="Total Amount" value={money(inv?.totalAmount)} />
          <InfoRow label="Payment Type" value={inv ? (inv.paymentType === 'full' ? 'Full' : 'Part') : ''} />
          <InfoRow label="Paid / Balance" value={inv ? `${money(inv.amountPaid)} / ${money(inv.balanceRemaining)}` : ''} />
          <InfoRow label="Period" value={inv?.programmePeriod} />
          <InfoRow label="Bank" value={[app.bankingDetail?.bankName, app.bankingDetail?.branchName].filter(Boolean).join(' · ')} />
          <InfoRow label="Account Holder" value={app.bankingDetail?.accountHolderName} />
          <InfoRow label="Account" value={app.bankingDetail?.accountNumber} />
        </Paper>

        {/* Nominees */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>Nominees</h2>
          {!app.nominees?.length ? <EmptyState>No nominees.</EmptyState> : app.nominees.map((n) => (
            <div key={n.id ?? n.nomineeNumber} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
              <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{n.fullName}</div>
                <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{[n.relationship, n.nicPassport, n.mobileNumber].filter(Boolean).join(' · ') || '-'}</div>
              </div>
              <Badge tone="verified" sx={{ alignSelf: 'center' }}>{Number(n.profitPercentage || 0)}%</Badge>
            </div>
          ))}
        </Paper>

        {/* Documents */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>Documents & Signatures</h2>
          {docs.map((d) => {
            const up = d.status === 'uploaded';
            const isOptional = optional.includes(d.documentType);
            return (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <IconTile size={28} radius={8} bg={up ? 'rgba(47,210,122,.14)' : isOptional ? 'rgba(255,255,255,.06)' : 'var(--orange-tint)'} color={up ? 'var(--green-700)' : isOptional ? 'var(--ink-faint)' : 'var(--orange-600)'}>
                  {up ? <CheckCircleIcon size={14} /> : <FileIcon size={14} />}
                </IconTile>
                <span style={{ fontSize: 13, fontWeight: 600, flex: 1, minWidth: 0 }}>{d.documentName}</span>
                {up && d.fileUrl ? (
                  <Button variant="text" size="small" component="a" href={fileUrl(d.fileUrl)} target="_blank" rel="noreferrer" aria-label={`View ${d.documentName}`}>View</Button>
                ) : isOptional
                  ? <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 600 }}>Not provided</span>
                  : <span style={{ fontSize: 11, color: 'var(--orange-600)', fontWeight: 700 }}>Missing</span>}
              </div>
            );
          })}
        </Paper>

        {/* Payments */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14 }}>Payments</h2>
          {!app.payments?.length ? <EmptyState>No additional payments recorded.</EmptyState> : app.payments.map((p) => (
            <InfoRow key={p.id} label={`${formatDate(p.paymentDate)} · ${p.paymentMethod || '-'}${p.receiptNumber ? ` · ${p.receiptNumber}` : ''}`} value={money(p.amount)} />
          ))}
        </Paper>
      </div>

      {/* Actions */}
      {app.status === 'pending_approval' && (
        <>
          <Box sx={{ mt: 3 }}><ErrorBox>{showReject ? '' : actionError}</ErrorBox></Box>
          <Box sx={{ display: 'flex', gap: 1.75, flexWrap: 'wrap', '& > *': { flex: { xs: '1 1 100%', sm: '0 0 auto' }, minWidth: { sm: 220 } } }}>
            <Button variant="contained" onClick={approve} loading={busy === 'approve'} disabled={!!busy} startIcon={<CheckCircleIcon size={17} />}>
              Approve Application
            </Button>
            <Button variant="outlined" color="error" onClick={() => { setActionError(''); setShowReject(true); }} disabled={!!busy}>
              Reject Application
            </Button>
          </Box>

          <Dialog open={showReject} onClose={() => !busy && setShowReject(false)} aria-labelledby="reject-title" fullWidth maxWidth="sm">
            <Box component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); reject(); }}>
              <DialogTitle id="reject-title">Reject application</DialogTitle>
              <DialogContent>
                <ErrorBox>{actionError}</ErrorBox>
                <Field
                  id="reject-reason"
                  label="Rejection Reason"
                  required
                  autoFocus
                  multiline
                  minRows={3}
                  placeholder="Tell the officer what to fix..."
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                />
              </DialogContent>
              <DialogActions>
                <Button variant="outlined" size="small" onClick={() => setShowReject(false)} disabled={!!busy}>Cancel</Button>
                <Button variant="contained" color="error" size="small" type="submit" loading={busy === 'reject'}>Confirm Rejection</Button>
              </DialogActions>
            </Box>
          </Dialog>
        </>
      )}
    </div>
  );
}
