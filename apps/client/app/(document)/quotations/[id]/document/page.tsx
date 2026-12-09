'use client';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { quotationsApi } from '@/lib/api';
import { formatDate, money } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { Quotation } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { BackButton, ErrorBox, InfoStrip, Loading } from '@/components/ui';
import { EditIcon, FileIcon } from '@/components/icons';

/** A4 at 96 dpi: the preview is drawn at this size and scaled to fit the screen. */
const PAGE_W = 794;
const PAGE_H = 1123;

const COMPANY = 'Prestige Glamour Group';

/** Every value printed on the document. All are plain text so any of them can be edited before download. */
type DocValues = Record<
  | 'company' | 'title' | 'quoteNo' | 'date' | 'validUntil' | 'status'
  | 'clientName' | 'telephone' | 'address'
  | 'category' | 'amount' | 'payoutType' | 'period' | 'rate'
  | 'payoutLabel' | 'payoutValue' | 'totalProfit' | 'maturity'
  | 'preparedBy' | 'notes',
  string
>;

function valuesFrom(q: Quotation): DocValues {
  const approved = q.status === 'approved';
  const pending = q.status === 'rejected' ? 'Rejected' : 'To be confirmed';
  const annual = q.payoutFrequency === 'annually';
  return {
    company: COMPANY,
    title: 'Investment Quotation',
    quoteNo: `Q-${q.id.slice(0, 8).toUpperCase()}`,
    date: formatDate(q.createdAt),
    validUntil: q.validUntil ? formatDate(q.validUntil) : '-',
    status: approved ? 'Approved' : q.status === 'rejected' ? 'Rejected' : 'Pending Head Office approval',
    clientName: q.clientName || '',
    telephone: q.telephone || '',
    address: q.address || '',
    category: q.nationality === 'islam' ? 'Islam (Shariah)' : 'Sinhala',
    amount: money(q.investmentAmount),
    payoutType: q.payoutFrequency === 'monthly' ? 'Monthly' : annual ? 'Annually' : '-',
    period: `${q.periodValue ?? ''} ${q.periodUnit ?? ''}`.trim(),
    rate: approved
      ? `${Number(q.ratePercentage)}%${q.payoutFrequency ? ' per year' : ''}${q.nationality === 'islam' ? ' (Fixed Shariah)' : ''}`
      : pending,
    payoutLabel: annual ? 'Annual Payout' : q.payoutFrequency ? 'Monthly Payout' : 'Monthly Profit',
    payoutValue: approved ? money(annual ? q.annualProfit : q.monthlyProfit) : pending,
    totalProfit: approved ? money(q.totalProfit) : pending,
    maturity: approved ? money(q.maturityValue) : pending,
    preparedBy: q.createdBy ? `${q.createdBy.firstName} ${q.createdBy.lastName}` : '',
    notes:
      (q.adminNotes ? `${q.adminNotes}\n` : '') +
      `This quotation is valid until ${q.validUntil ? formatDate(q.validUntil) : 'the date agreed with your officer'}. ` +
      'Final rates are confirmed by Head Office. Returns are paid to the bank account given in the investor application.',
  };
}

export default function QuotationDocumentPage() {
  return (
    <Suspense fallback={<Loading />}>
      <QuotationDocument />
    </Suspense>
  );
}

/** Readable names for the editable values, for screen readers. */
const FIELD_NAMES: Record<keyof DocValues, string> = {
  company: 'Company name', title: 'Document title', quoteNo: 'Quotation number', date: 'Date', validUntil: 'Valid until',
  status: 'Status', clientName: 'Client name', telephone: 'Telephone', address: 'Address', category: 'Client category',
  amount: 'Investment amount', payoutType: 'Payout type', period: 'Investment period', rate: 'Rate',
  payoutLabel: 'Payout label', payoutValue: 'Payout amount', totalProfit: 'Total profit', maturity: 'Maturity value',
  preparedBy: 'Prepared by', notes: 'Terms and notes',
};

function QuotationDocument() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [values, setValues] = useState<DocValues | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  // Bumped on "Reset" so the editable fields re-render with the original values
  const [version, setVersion] = useState(0);
  const original = useRef<DocValues | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    quotationsApi.getById(id, token)
      .then((q) => { const v = valuesFrom(q); original.current = v; setValues(v); })
      .catch((err) => setError(errorMessage(err, 'Could not load quotation')));
  }, [token, id]);

  // Scale the A4 page down to the available width
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / PAGE_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [values]);

  const set = (key: keyof DocValues, text: string) => setValues((v) => (v ? { ...v, [key]: text } : v));

  const download = async () => {
    if (!page.current || !values) return;
    setDownloading(true);
    const wasEditing = editing;
    setEditing(false);
    try {
      // Let the page re-render without the edit outlines before capturing it
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const [{ toJpeg }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
      // JPEG keeps the file small (well under 1 MB) while staying sharp when printed
      const img = await toJpeg(page.current, {
        quality: 0.92, pixelRatio: 2.5, backgroundColor: '#ffffff', width: PAGE_W, height: PAGE_H,
        style: { transform: 'none' },
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      pdf.addImage(img, 'JPEG', 0, 0, 210, 297);
      const name = (values.clientName || 'Client').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-');
      pdf.save(`Quotation-${name}-${values.quoteNo}.pdf`);
    } catch (err) {
      toast(errorMessage(err, 'Could not create the PDF'), 'error');
    } finally {
      setEditing(wasEditing);
      setDownloading(false);
    }
  };

  /** One value on the page: plain text, editable in place while editing is on. */
  const E = ({ k, block, onDark, style }: { k: keyof DocValues; block?: boolean; onDark?: boolean; style?: React.CSSProperties }) => {
    const Tag = block ? 'div' : 'span';
    return (
      <Tag
        key={`${k}-${version}`}
        contentEditable={editing}
        suppressContentEditableWarning
        spellCheck={false}
        role={editing ? 'textbox' : undefined}
        aria-label={editing ? FIELD_NAMES[k] : undefined}
        onBlur={(e) => set(k, e.currentTarget.innerText)}
        style={{
          whiteSpace: 'pre-wrap', outline: 'none', borderRadius: 3,
          // inline-block + min size keeps an empty field tappable while editing
          ...(editing && {
            boxShadow: '0 0 0 1px #9BD3B0', cursor: 'text',
            // on the green total bar keep the text readable
            background: onDark ? 'rgba(255,255,255,0.18)' : '#F1FAF4',
            display: block ? 'block' : 'inline-block', minWidth: '4em', minHeight: '1.2em',
          }),
          ...style,
        }}
      >
        {values?.[k] || (editing ? '' : '-')}
      </Tag>
    );
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 3, display: 'flex', alignItems: 'center', gap: 1.25, p: '12px 16px', background: 'var(--bg)', borderBottom: '1px solid var(--line)' }}>
        <BackButton onClick={() => router.back()} />
        <Box component="h1" sx={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Quotation</Box>
        {values && (
          <>
            <Button variant={editing ? 'contained' : 'outlined'} size="small" startIcon={<EditIcon size={15} />} onClick={() => setEditing((e) => !e)} aria-pressed={editing}>
              {editing ? 'Done' : 'Edit'}
            </Button>
            <Button variant="contained" size="small" startIcon={<FileIcon size={15} />} onClick={download} loading={downloading}>PDF</Button>
          </>
        )}
      </Box>

      <Box sx={{ flex: 1, p: { xs: '14px 12px 28px', md: '24px' }, maxWidth: PAGE_W + 48, width: '100%', mx: 'auto' }}>
        <ErrorBox>{error}</ErrorBox>
        {!values ? (!error && <Loading />) : (
          <>
            <InfoStrip>
              {editing
                ? <span>Tap any value on the page to change it. Changes are only for this download and are not saved. <Button variant="text" size="small" sx={{ p: 0, minWidth: 0, verticalAlign: 'baseline' }} onClick={() => { if (original.current) setValues(original.current); setVersion((n) => n + 1); }}>Reset</Button></span>
                : <span>Preview of the quotation document. Use <b>Edit</b> to change values, then <b>PDF</b> to download.</span>}
            </InfoStrip>

            {/* The page: fixed A4 size, scaled to fit */}
            <div ref={frame} style={{ width: '100%', marginTop: 12, height: PAGE_H * scale }}>
              <div style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${scale})`, transformOrigin: 'top left', boxShadow: '0 6px 30px rgba(0,0,0,.25)', borderRadius: 4 }}>
                <div ref={page} style={docStyles.page}>
                  {/* Letterhead */}
                  <div style={docStyles.head}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo.png" alt="" width={64} height={64} style={{ objectFit: 'contain' }} />
                    <div style={{ flex: 1 }}>
                      <E k="company" block style={{ fontSize: 24, fontWeight: 800, color: '#14532D', letterSpacing: '-.01em' }} />
                      <div style={{ fontSize: 12, color: '#5B6B60', marginTop: 2 }}>Head Office · Investor Services</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <E k="title" block style={{ fontSize: 18, fontWeight: 800, color: '#1A7A44' }} />
                      <div style={{ fontSize: 12, color: '#5B6B60', marginTop: 4 }}>No. <E k="quoteNo" style={{ fontWeight: 700, color: '#17281E' }} /></div>
                    </div>
                  </div>

                  {/* Dates */}
                  <div style={docStyles.metaRow}>
                    <Meta label="Date"><E k="date" /></Meta>
                    <Meta label="Valid Until"><E k="validUntil" /></Meta>
                    <Meta label="Status"><E k="status" /></Meta>
                  </div>

                  {/* Client */}
                  <Section title="Client Details">
                    <Row label="Client Name"><E k="clientName" /></Row>
                    <Row label="Telephone"><E k="telephone" /></Row>
                    <Row label="Address"><E k="address" /></Row>
                  </Section>

                  {/* Investment */}
                  <Section title="Investment Details">
                    <Row label="Client Category"><E k="category" /></Row>
                    <Row label="Investment Amount"><E k="amount" style={{ fontWeight: 800 }} /></Row>
                    <Row label="Payout Type"><E k="payoutType" /></Row>
                    <Row label="Investment Period"><E k="period" /></Row>
                    <Row label="Rate"><E k="rate" /></Row>
                  </Section>

                  {/* Returns */}
                  <Section title="Expected Returns">
                    <Row label={<E k="payoutLabel" />}><E k="payoutValue" style={{ fontWeight: 700 }} /></Row>
                    <Row label="Total Profit"><E k="totalProfit" style={{ fontWeight: 700 }} /></Row>
                    <div style={docStyles.total}>
                      <span>Maturity Value</span>
                      <E k="maturity" onDark />
                    </div>
                  </Section>

                  {/* Notes */}
                  <Section title="Terms & Notes">
                    <E k="notes" block style={{ fontSize: 12, lineHeight: 1.6, color: '#3D4B42' }} />
                  </Section>

                  {/* Signatures */}
                  <div style={docStyles.signs}>
                    <div style={docStyles.sign}>
                      <div style={docStyles.signLine} />
                      <E k="preparedBy" block style={{ fontWeight: 700 }} />
                      <div style={{ color: '#5B6B60' }}>Prepared by (Marketing Officer)</div>
                    </div>
                    <div style={docStyles.sign}>
                      <div style={docStyles.signLine} />
                      <div style={{ fontWeight: 700 }}>&nbsp;</div>
                      <div style={{ color: '#5B6B60' }}>Client Signature</div>
                    </div>
                  </div>

                  <div style={docStyles.foot}>{values.company} · This is a quotation only and does not form an investment agreement.</div>
                </div>
              </div>
            </div>
          </>
        )}
      </Box>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 22 }}>
      <h2 style={docStyles.sectionTitle}>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={docStyles.row}>
      <span style={{ color: '#5B6B60', flexShrink: 0 }}>{label}</span>
      <span style={{ textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere' }}>{children}</span>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: '#7A897F' }}>{label}</div>
      <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{children}</div>
    </div>
  );
}

/** Print colours are fixed (white paper) and do not follow the app's dark mode. */
const docStyles: Record<string, React.CSSProperties> = {
  page: {
    width: PAGE_W, height: PAGE_H, background: '#fff', color: '#17281E', padding: '44px 56px', boxSizing: 'border-box',
    fontFamily: 'Inter, "Helvetica Neue", Arial, sans-serif', fontSize: 13.5, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    borderTop: '8px solid #1A7A44',
  },
  head: { display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 18, borderBottom: '2px solid #E2EAE4' },
  metaRow: { display: 'flex', gap: 16, marginTop: 18, padding: '14px 18px', background: '#F3F8F4', borderRadius: 8 },
  sectionTitle: { fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#1A7A44', margin: '0 0 6px' },
  row: { display: 'flex', justifyContent: 'space-between', gap: 24, padding: '8px 0', borderBottom: '1px solid #EDF1EE' },
  total: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, padding: '12px 16px', borderRadius: 8,
    background: '#1A7A44', color: '#fff', fontSize: 16, fontWeight: 800,
  },
  signs: { display: 'flex', gap: 48, marginTop: 'auto', paddingTop: 30, fontSize: 12 },
  sign: { flex: 1 },
  signLine: { borderBottom: '1px solid #9AA79E', height: 40, marginBottom: 6 },
  foot: { marginTop: 22, paddingTop: 12, borderTop: '1px solid #E2EAE4', fontSize: 10.5, color: '#7A897F', textAlign: 'center' },
};
