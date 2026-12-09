'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { quotationsApi } from '@/lib/api';
import { daysFromToday, formatDate, formatDateTime, isExpired, money } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import { DEFAULT_PAYOUT_RATES, type PayoutFrequency, type Quotation } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import { Badge, type BadgeTone, EmptyState, ErrorBox, Field, InfoRow, InfoStrip, Loading, MobileHeader, Segmented, SectionTitle } from '@/components/ui';
import { PercentIcon, CalendarIcon, CardIcon, PhoneIcon, PinIcon } from '@/components/icons';

const ISLAM_RATE = 20;
const ISLAM_PERIOD = 60;
const DEFAULT_VALID_DAYS = 30;
const PAYOUT_LABEL: Record<PayoutFrequency, string> = { monthly: 'Monthly', annually: 'Annually' };

const quotationBadge = (status: Quotation['status']): { tone: BadgeTone; label: string } =>
  status === 'approved' ? { tone: 'verified', label: 'Approved' }
    : status === 'rejected' ? { tone: 'rejected', label: 'Rejected' }
      : { tone: 'pending', label: 'Pending Rate' };

export default function QuotationPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [nationality, setNationality] = useState<'sinhala' | 'islam'>('sinhala');
  const [amount, setAmount] = useState('');
  const [period, setPeriod] = useState('12');
  const [periodUnit, setPeriodUnit] = useState<'months' | 'years'>('months');
  const [clientName, setClientName] = useState('');
  const [telephone, setTelephone] = useState('');
  const [address, setAddress] = useState('');
  const [validUntil, setValidUntil] = useState(() => daysFromToday(DEFAULT_VALID_DAYS));
  const [payout, setPayout] = useState<PayoutFrequency>('annually');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Quotation | null>(null);
  const [mine, setMine] = useState<Quotation[] | null>(null);

  const loadMine = (t: string) =>
    quotationsApi.getAll({ pageNumber: 0, size: 20 }, t).then((r) => setMine(r.content)).catch(() => setMine([]));

  useEffect(() => {
    if (token) loadMine(token);
  }, [token]);

  // Opened from a notification: /quotation?id=<quotation id> shows that quotation
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (token && id) quotationsApi.getById(id, token).then(setResult).catch(() => setError('Quotation not found'));
  }, [token]);

  const isIslam = nationality === 'islam';
  const preparedBy = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || '-';

  // Estimate with the default yearly rate; Head Office confirms the final rate
  const amt = parseFloat(amount);
  const months = isIslam ? ISLAM_PERIOD : (parseInt(period) || 0) * (periodUnit === 'years' ? 12 : 1);
  // Shariah uses its fixed yearly rate; the others the default for the payout type
  const defaultRate = isIslam ? ISLAM_RATE : DEFAULT_PAYOUT_RATES[payout];
  const estimate = amt > 0 ? (() => {
    const annual = amt * defaultRate / 100;
    const total = annual * months / 12;
    return { annual, monthly: annual / 12, total, maturity: amt + total };
  })() : null;

  const handleSubmit = async () => {
    if (!token) return;
    if (!telephone.trim()) { setError('Telephone number is required'); return; }
    if (!/^\+?[0-9][0-9 -]{8,14}$/.test(telephone.trim())) { setError('Enter a valid telephone number'); return; }
    if (!validUntil || validUntil < daysFromToday(0)) { setError('"Valid until" must be today or later'); return; }
    if (!amt || amt <= 0) { setError('Enter an investment amount greater than 0'); return; }
    if (!isIslam && !(parseInt(period) > 0)) { setError('Investment period is required'); return; }
    setError('');
    setLoading(true);
    try {
      const q = await quotationsApi.create({
        clientName: clientName.trim() || undefined,
        telephone: telephone.trim(),
        address: address.trim() || undefined,
        validUntil,
        payoutFrequency: isIslam ? undefined : payout,
        nationality,
        investmentAmount: amt,
        periodValue: isIslam ? undefined : parseInt(period),
        periodUnit: isIslam ? undefined : periodUnit,
      }, token);
      setResult(q);
      toast(q.status === 'approved' ? 'Quotation calculated' : 'Quotation sent to Head Office for a rate');
      loadMine(token);
    } catch (err) {
      setError(errorMessage(err, 'Error submitting quotation'));
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null); setAmount(''); setClientName(''); setTelephone(''); setAddress('');
    setValidUntil(daysFromToday(DEFAULT_VALID_DAYS));
  };

  return (
    <div className="mobile-container" style={{ minHeight: '100dvh' }}>
      <MobileHeader title="Quotation Generator" onBack={() => router.back()} />

      <Box sx={{ p: '14px 20px 22px' }}>
        {!result ? (
          <Box component="form" noValidate onSubmit={(e: React.FormEvent) => { e.preventDefault(); handleSubmit(); }}>
            <Box sx={{ mb: 2 }}>
              <Segmented
                label="Client Category"
                value={nationality}
                onChange={setNationality}
                options={[{ value: 'sinhala', label: 'Sinhala' }, { value: 'islam', label: 'Islam (Shariah)' }]}
              />
            </Box>

            <InfoStrip sx={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <span aria-hidden>📋</span>
              {isIslam
                ? <span>Rate: <strong>{ISLAM_RATE}% a year, fixed</strong> · Period: <strong>{ISLAM_PERIOD} months</strong> · calculated instantly</span>
                : <span>Default yearly rate: <strong>Monthly payout {DEFAULT_PAYOUT_RATES.monthly}%</strong> · <strong>Annual payout {DEFAULT_PAYOUT_RATES.annually}%</strong>. Head Office confirms the final rate.</span>}
            </InfoStrip>

            <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mb: 1.75 }}>
              Prepared by <strong style={{ color: 'var(--ink)' }}>{preparedBy}</strong>
            </Box>

            <ErrorBox>{error}</ErrorBox>

            <Box className="field-grid" sx={{ rowGap: '13px', mb: '13px' }}>
              <Field label="Client Name (Optional)" placeholder="Enter client name" autoComplete="off" value={clientName} onChange={(e) => setClientName(e.target.value)} />
              <Field label="Telephone Number" required icon={<PhoneIcon />} type="tel" autoComplete="tel" htmlInput={{ inputMode: 'tel' }} placeholder="e.g. 0771234567" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
              <Field label="Address (Optional)" icon={<PinIcon />} autoComplete="street-address" placeholder="Enter client address" value={address} onChange={(e) => setAddress(e.target.value)} />
              <Field label="Valid Until" required icon={<CalendarIcon />} type="date" htmlInput={{ min: daysFromToday(0) }} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
              <Field label="Investment Amount (Rs.)" required icon={<CardIcon />} type="number" htmlInput={{ inputMode: 'decimal', min: 0 }} placeholder="e.g. 500000" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Box>

            {!isIslam && (
              <Box sx={{ mb: '13px' }}>
                <Segmented
                  label="Payout Type"
                  value={payout}
                  onChange={setPayout}
                  options={(['monthly', 'annually'] as const).map((f) => ({ value: f, label: `${PAYOUT_LABEL[f]} (${DEFAULT_PAYOUT_RATES[f]}%)` }))}
                />
              </Box>
            )}

            {!isIslam && (
              <div className="field-pair" style={{ marginBottom: 13 }}>
                <Field label="Period" required icon={<CalendarIcon />} type="number" htmlInput={{ inputMode: 'numeric', min: 1 }} placeholder="12" value={period} onChange={(e) => setPeriod(e.target.value)} />
                <Segmented
                  label="Unit"
                  value={periodUnit}
                  onChange={setPeriodUnit}
                  options={[{ value: 'months', label: 'Months' }, { value: 'years', label: 'Years' }]}
                />
              </div>
            )}

            {estimate && (
              <Paper variant="glassMd" sx={{ p: 1.75, mb: 0.75 }} aria-live="polite">
                <Box sx={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-soft)', mb: 0.75 }}>
                  {isIslam ? `Calculated at ${defaultRate}% a year (fixed Shariah rate)` : `Estimate at ${defaultRate}% a year (final rate set by Head Office)`}
                </Box>
                {isIslam && <InfoRow label="Annual Profit" value={money(estimate.annual)} />}
                {isIslam || payout === 'monthly'
                  ? <InfoRow label={isIslam ? 'Monthly Profit' : 'Monthly Payout'} value={money(estimate.monthly)} />
                  : <InfoRow label="Annual Payout" value={money(estimate.annual)} />}
                {months > 0 && <InfoRow label="Total Profit" value={money(estimate.total)} />}
                {months > 0 && <InfoRow label="Maturity Value" value={money(estimate.maturity)} />}
              </Paper>
            )}

            <Button variant="contained" type="submit" fullWidth sx={{ mt: 0.75 }} loading={loading} startIcon={<PercentIcon size={17} />}>
              {isIslam ? 'Calculate Shariah Quotation' : 'Request Quotation'}
            </Button>
          </Box>
        ) : (
          <div>
            <SectionTitle sx={{ mb: 1.5 }}>Quotation Summary</SectionTitle>
            <Paper variant="glass" sx={{ p: 2.25 }}>
              <QuotationRows q={result} />
            </Paper>
            <Button variant="outlined" fullWidth sx={{ mt: 2 }} onClick={() => router.push(`/quotations/${result.id}/document`)}>View &amp; Download PDF</Button>
            <Button variant="contained" fullWidth sx={{ mt: 1.25 }} onClick={reset}>New Quotation</Button>
          </div>
        )}

        {/* My quotations */}
        <SectionTitle sx={{ m: '26px 0 12px' }}>My Quotations</SectionTitle>
        {mine === null ? <Loading /> : mine.length === 0 ? (
          <Paper variant="glassMd"><EmptyState>No quotations yet.</EmptyState></Paper>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mine.map((q) => {
              const b = quotationBadge(q.status);
              return (
                <Paper key={q.id} variant="glassMd" component="button" type="button" onClick={() => { setResult(q); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  sx={{ p: 1.75, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit', width: '100%', '&:hover': { boxShadow: 'var(--shadow-sm)' }, '&:focus-visible': { outline: '2px solid var(--green-700)', outlineOffset: 2 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{q.clientName || 'Unnamed client'}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
                        {money(q.investmentAmount)} · {q.periodValue} {q.periodUnit}{q.payoutFrequency ? ` · ${PAYOUT_LABEL[q.payoutFrequency]}` : ''} · {formatDate(q.createdAt)}
                      </div>
                    </div>
                    <Badge tone={isExpired(q.validUntil) && q.status === 'pending' ? 'rejected' : b.tone}>
                      {q.status === 'approved' ? `${Number(q.ratePercentage)}%` : isExpired(q.validUntil) && q.status === 'pending' ? 'Expired' : b.label}
                    </Badge>
                  </div>
                </Paper>
              );
            })}
          </div>
        )}
      </Box>
    </div>
  );
}

function QuotationRows({ q }: { q: Quotation }) {
  const approved = q.status === 'approved';
  const pendingText = q.status === 'rejected' ? 'Rejected' : 'Pending Rate';
  const by = q.createdBy ? `${q.createdBy.firstName} ${q.createdBy.lastName}` : '-';
  return (
    <>
      <InfoRow label="Client" value={q.clientName || 'Unnamed client'} />
      {q.telephone && <InfoRow label="Telephone" value={q.telephone} />}
      {q.address && <InfoRow label="Address" value={q.address} />}
      <InfoRow label="Investment Amount" value={money(q.investmentAmount)} />
      {q.payoutFrequency && <InfoRow label="Payout Type" value={PAYOUT_LABEL[q.payoutFrequency]} />}
      <InfoRow label="Rate" value={approved ? `${Number(q.ratePercentage)}%${q.payoutFrequency ? ' a year' : ''}${q.nationality === 'islam' ? ' (Fixed Shariah)' : ''}` : `${pendingText} (Head Office)`} />
      <InfoRow label="Period" value={`${q.periodValue} ${q.periodUnit}`} />
      {q.payoutFrequency === 'annually'
        ? <InfoRow label="Annual Payout" value={approved ? money(q.annualProfit) : pendingText} />
        : <InfoRow label={q.payoutFrequency ? 'Monthly Payout' : 'Monthly Profit'} value={approved ? money(q.monthlyProfit) : pendingText} />}
      <InfoRow label="Total Profit" value={approved ? money(q.totalProfit) : pendingText} />
      <InfoRow label="Maturity Value" value={approved ? money(q.maturityValue) : pendingText} />
      {q.validUntil && <InfoRow label="Valid Until" value={`${formatDate(q.validUntil)}${isExpired(q.validUntil) ? ' (expired)' : ''}`} />}
      <InfoRow label="Prepared By" value={`${by} · ${formatDateTime(q.createdAt)}`} />
      {q.adminNotes && <InfoRow label="Head Office Note" value={q.adminNotes} />}
    </>
  );
}
