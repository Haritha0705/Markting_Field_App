'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi, fileUrl } from '@/lib/api';
import { formatDate, getInitials, money, statusBadge, today } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { Application } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { Badge, EmptyState, ErrorBox, Field, IconTile, InfoRow, Loading, MobileHeader, PillTabs, Segmented, UserAvatar } from '@/components/ui';
import {
  UserIcon, CardIcon, PinIcon, PhoneIcon, MailIcon,
  CheckCircleIcon, FileIcon, CalendarIcon, EditIcon, TagIcon,
} from '@/components/icons';

const TABS = ['overview', 'investment', 'documents', 'payments'] as const;

export default function ClientDetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ClientDetail />
    </Suspense>
  );
}

function ClientDetail() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const toast = useToast();
  const [c, setC] = useState<Application | null>(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('overview');

  // Record payment form
  const [showPay, setShowPay] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(today());
  const [payMethod, setPayMethod] = useState('Cash');
  const [payReceipt, setPayReceipt] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    applicationsApi.getById(id, token).then(setC).catch((err) => setError(errorMessage(err, 'Could not load client')));
  }, [token, id]);

  const recordPayment = async () => {
    if (!token || !c) return;
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) { setPayError('Enter an amount greater than 0'); return; }
    setPaying(true);
    setPayError('');
    try {
      const updated = await applicationsApi.addPayment(c.id, {
        amount, paymentDate: payDate, paymentMethod: payMethod, receiptNumber: payReceipt || undefined,
      }, token);
      setC(updated);
      setShowPay(false);
      setPayAmount('');
      setPayReceipt('');
      toast('Payment recorded');
    } catch (err) {
      setPayError(errorMessage(err, 'Could not record payment'));
    } finally {
      setPaying(false);
    }
  };

  const header = (
    <MobileHeader title="Client Profile" onBack={() => router.back()}>
      {c && <Badge tone={statusBadge(c.status).tone}>{statusBadge(c.status).label}</Badge>}
    </MobileHeader>
  );

  if (!c) {
    return (
      <div className="mobile-container" style={{ minHeight: '100dvh' }}>
        {header}
        <div style={{ padding: '14px 20px' }}>{error ? <ErrorBox>{error}</ErrorBox> : <Loading />}</div>
      </div>
    );
  }

  const inv = c.investment;
  const editable = c.status === 'draft' || c.status === 'rejected';
  const canPay = (c.status === 'pending_approval' || c.status === 'approved') && Number(inv?.balanceRemaining || 0) > 0;

  return (
    <div className="mobile-container" style={{ minHeight: '100dvh' }}>
      {header}

      {c.status === 'rejected' && c.rejectionReason && (
        <div style={{ margin: '10px 20px 0' }}>
          <ErrorBox>Rejected: {c.rejectionReason}</ErrorBox>
        </div>
      )}

      {/* Profile Card */}
      <div className="overview-card" style={{ margin: '14px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <UserAvatar size={52} sx={{ fontSize: 18, background: 'rgba(255,255,255,.2)', color: '#fff' }}>
            {getInitials(c.fullName)}
          </UserAvatar>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 800, overflowWrap: 'anywhere' }}>{c.fullName}</div>
            <div style={{ fontSize: 12, opacity: .85, marginTop: 2 }}>{c.referenceNumber}</div>
            {c.occupation && <div style={{ fontSize: 11, opacity: .7, marginTop: 2 }}>{c.occupation}</div>}
          </div>
        </div>
        <div className="stat-split" style={{ marginTop: 16, borderTop: '1px solid rgba(255,255,255,.15)', paddingTop: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div className="stat-amount">{money(inv?.totalAmount)}</div>
            <div style={{ fontSize: 11, opacity: .8 }}>Total Investment</div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="stat-amount">{money(inv?.balanceRemaining)}</div>
            <div style={{ fontSize: 11, opacity: .8 }}>Balance</div>
          </div>
        </div>
      </div>

      {editable && (
        <div style={{ padding: '14px 20px 0' }}>
          <Button variant="contained" fullWidth component={Link} href={`/clients/new?id=${c.id}`} startIcon={<EditIcon size={16} />}>
            {c.status === 'rejected' ? 'Fix & Resubmit' : 'Continue Application'}
          </Button>
        </div>
      )}

      {/* Tabs */}
      <PillTabs
        label="Client details"
        value={activeTab}
        onChange={setActiveTab}
        items={TABS.map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
        sx={{ p: '16px 20px 0' }}
      />

      {/* Content */}
      <div style={{ padding: '14px 20px 22px', flex: 1, overflowY: 'auto' }}>
        {activeTab === 'overview' && (
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>Personal Information</h2>
            <Paper variant="glass" sx={{ p: 2 }}>
              {[
                { icon: UserIcon, label: 'Full Name', value: c.fullName },
                { icon: CardIcon, label: 'NIC / Passport', value: c.nicPassport },
                { icon: CalendarIcon, label: 'Date of Birth', value: c.dateOfBirth ? formatDate(c.dateOfBirth) : '' },
                { icon: PhoneIcon, label: 'Mobile', value: c.mobileNumber },
                { icon: MailIcon, label: 'Email', value: c.emailAddress, badge: c.emailAddress ? (c.emailVerified ? <Badge tone="verified">Verified</Badge> : <Badge tone="pending">Not verified</Badge>) : null },
                { icon: PinIcon, label: 'Address', value: c.residentialAddress },
                { icon: UserIcon, label: 'Nationality', value: c.nationality === 'islam' ? 'Islam' : 'Sinhala' },
                { icon: TagIcon, label: 'Branch', value: c.branch ? `${c.branch.name} (${c.branch.code})` : 'Head Office' },
              ].map((item: { icon: typeof UserIcon; label: string; value?: string | null; badge?: React.ReactNode }) => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                  <IconTile size={32} radius={9}><item.icon size={15} /></IconTile>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 1, overflowWrap: 'anywhere' }}>{item.value || '-'}</div>
                  </div>
                  {item.badge}
                </div>
              ))}
            </Paper>

            <h2 style={{ fontSize: 14, fontWeight: 800, marginTop: 20, marginBottom: 10 }}>Nominees</h2>
            {!c.nominees?.length ? (
              <Paper variant="glassMd"><EmptyState>No nominees added.</EmptyState></Paper>
            ) : c.nominees.map((n) => (
              <Paper variant="glassMd" key={n.id ?? n.nomineeNumber} sx={{ p: 1.75, mb: 1.25 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{n.fullName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-soft)', marginTop: 2 }}>{n.relationship || '-'}</div>
                  </div>
                  <Badge tone="verified">{Number(n.profitPercentage || 0)}%</Badge>
                </div>
              </Paper>
            ))}
          </div>
        )}

        {activeTab === 'investment' && (
          <Paper variant="glass" sx={{ p: 2 }}>
            {!inv ? <EmptyState>Investment details not entered yet.</EmptyState> : (
              <>
                <InfoRow label="Asset Category" value={inv.assetCategory} />
                <InfoRow label="Location" value={inv.projectLocation} />
                <InfoRow label="Package / Plot" value={inv.packagePlotSize} />
                <InfoRow label="Total Amount" value={money(inv.totalAmount)} />
                <InfoRow label="Payment Type" value={inv.paymentType === 'full' ? 'Full Payment' : 'Part Payment'} />
                <InfoRow label="Amount Paid" value={money(inv.amountPaid)} />
                <InfoRow label="Balance" value={money(inv.balanceRemaining)} />
                <InfoRow label="Period" value={inv.programmePeriod} />
              </>
            )}

            <h2 style={{ fontSize: 14, fontWeight: 800, marginTop: 18, marginBottom: 10 }}>Banking Details</h2>
            <InfoRow label="Bank" value={c.bankingDetail?.bankName} />
            <InfoRow label="Branch" value={c.bankingDetail?.branchName} />
            <InfoRow label="Account Holder" value={c.bankingDetail?.accountHolderName} />
            <InfoRow label="Account No" value={c.bankingDetail?.accountNumber} />
          </Paper>
        )}

        {activeTab === 'documents' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {!(c.documents || []).length && <Paper variant="glassMd"><EmptyState>No documents yet.</EmptyState></Paper>}
            {(c.documents || []).map(d => {
              const up = d.status === 'uploaded';
              return (
                <Paper variant="glassMd" key={d.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: '13px 14px' }}>
                  <IconTile bg={up ? 'rgba(47,210,122,.14)' : 'rgba(255,255,255,.06)'} color={up ? 'var(--green-700)' : 'var(--ink-faint)'}>
                    {up ? <CheckCircleIcon size={16} /> : <FileIcon size={16} />}
                  </IconTile>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{d.documentName}</div>
                    <div style={{ fontSize: 11, color: up ? 'var(--green-700)' : 'var(--orange-600)', fontWeight: 600, marginTop: 2 }}>
                      {up ? `Uploaded ${formatDate(d.uploadedAt)}` : d.status === 'not_applicable' ? 'Not applicable' : 'Pending'}
                    </div>
                  </div>
                  {up && d.fileUrl && (
                    <Button variant="text" component="a" href={fileUrl(d.fileUrl)} target="_blank" rel="noreferrer" aria-label={`View ${d.documentName}`}>View</Button>
                  )}
                </Paper>
              );
            })}
          </div>
        )}

        {activeTab === 'payments' && (
          <div>
            {canPay && !showPay && (
              <Button variant="contained" fullWidth sx={{ mb: 1.75 }} onClick={() => setShowPay(true)}>Record Payment</Button>
            )}
            {showPay && (
              <Paper variant="glass" component="form" sx={{ p: 2, mb: 1.75 }} onSubmit={(e: React.FormEvent) => { e.preventDefault(); recordPayment(); }}>
                <ErrorBox>{payError}</ErrorBox>
                <Stack sx={{ gap: 1.5 }}>
                  <Field label={`Amount (Rs.) · Balance ${money(inv?.balanceRemaining)}`} icon={<CardIcon />} type="number" htmlInput={{ inputMode: 'decimal', min: 0 }} value={payAmount} onChange={e => setPayAmount(e.target.value)} placeholder="100000" />
                  <Field label="Payment Date" icon={<CalendarIcon />} type="date" htmlInput={{ max: today() }} value={payDate} onChange={e => setPayDate(e.target.value)} />
                  <Segmented label="Method" value={payMethod} onChange={setPayMethod} options={['Cash', 'Bank Transfer', 'Cheque'].map(m => ({ value: m, label: m }))} />
                  <Field label="Receipt Number (Optional)" value={payReceipt} onChange={e => setPayReceipt(e.target.value)} placeholder="RCP-001" />
                  <Box sx={{ display: 'flex', gap: 1.25 }}>
                    <Button variant="outlined" sx={{ flex: 0.5 }} onClick={() => setShowPay(false)}>Cancel</Button>
                    <Button variant="contained" type="submit" sx={{ flex: 1 }} loading={paying}>Save Payment</Button>
                  </Box>
                </Stack>
              </Paper>
            )}
            {(c.status === 'draft' || c.status === 'rejected') && (
              <Paper variant="glassMd" sx={{ p: 1.75, mb: 1.75, fontSize: 13, color: 'var(--ink-soft)' }}>
                Payments can be recorded once the application is submitted.
              </Paper>
            )}
            {!c.payments?.length ? (
              <Paper variant="glassMd"><EmptyState>No payments recorded yet.</EmptyState></Paper>
            ) : c.payments.map((p) => (
              <Paper variant="glassMd" key={p.id} sx={{ p: 1.75, mb: 1.25 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--green-700)' }}>{money(p.amount)}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 3 }}>{p.paymentMethod || '-'}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{formatDate(p.paymentDate)}</div>
                    {p.receiptNumber && <div style={{ fontSize: 11, color: 'var(--ink-soft)', marginTop: 2 }}>{p.receiptNumber}</div>}
                  </div>
                </div>
              </Paper>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
