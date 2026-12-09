'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi, branchesApi, fileUrl, imageUrl } from '@/lib/api';
import { money } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { Application, Branch, DocumentType } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import type { StepIconProps } from '@mui/material/StepIcon';
import { BackButton, ErrorBox, Field, IconTile, InfoStrip, Loading, Segmented, Select } from '@/components/ui';
import { MAX_UPLOAD_BYTES, shrinkImage } from '@/lib/image';
import {
  UserIcon, CardIcon, PinIcon, CalendarIcon,
  PhoneIcon, MailIcon, FileIcon, CheckIcon, UploadIcon, ShieldIcon, EditIcon,
} from '@/components/icons';

const STEPS = [
  { num: 1, title: 'Personal Details', heading: 'Investor Information', sub: 'Fill in the investor personal information' },
  { num: 2, title: 'Investment Details', sub: 'Package & payment' },
  { num: 3, title: 'Banking Details', sub: 'Account information' },
  { num: 4, title: 'Nominee / Contact', sub: 'Up to 4 nominees' },
  { num: 5, title: 'Documents', sub: 'Upload documents (optional)' },
  { num: 6, title: 'Declaration', sub: 'Terms & conditions' },
  { num: 7, title: 'Signature', sub: 'Verify & collect signatures' },
];

const DOC_LIST: { type: DocumentType; name: string; required: boolean }[] = [
  { type: 'nic_passport', name: 'NIC / Passport Copy', required: false },
  { type: 'proof_of_address', name: 'Proof of Address', required: false },
  { type: 'investor_photograph', name: 'Investor Photograph', required: false },
  { type: 'bank_confirmation', name: 'Bank Confirmation Letter', required: false },
  { type: 'source_of_funds', name: 'Source of Funds Document', required: false },
  { type: 'land_allocation', name: 'Land Allocation Document', required: false },
];

const SIGNATURES: { type: DocumentType; label: string }[] = [
  { type: 'investor_signature', label: 'Investor Signature' },
  { type: 'officer_signature', label: 'Officer Signature' },
];

type NomineeForm = { fullName: string; relationship: string; nicPassport: string; mobileNumber: string; profitPercentage: string };
const emptyNominee = (): NomineeForm => ({ fullName: '', relationship: '', nicPassport: '', mobileNumber: '', profitPercentage: '' });
const MOBILE_RE = /^\+?[0-9 ]{9,15}$/;

export default function NewClientPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewClientWizard />
    </Suspense>
  );
}

function NewClientWizard() {
  const { token, user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const resumeId = useSearchParams().get('id');

  const [app, setApp] = useState<Application | null>(null);
  const [hydrating, setHydrating] = useState(!!resumeId);
  const [loadError, setLoadError] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  // A brand-new application opens on the step overview first
  const [showOverview, setShowOverview] = useState(!resumeId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [branches, setBranches] = useState<Branch[]>([]);

  // Step 1 - Personal Details
  const [officerName, setOfficerName] = useState('');
  const [regionalManager, setRegionalManager] = useState('');
  const [investorType, setInvestorType] = useState('individual');
  const [jointName, setJointName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [otherType, setOtherType] = useState('');
  const [fullName, setFullName] = useState('');
  const [nicPassport, setNicPassport] = useState('');
  const [dob, setDob] = useState('');
  const [nationality, setNationality] = useState('sinhala');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [branchId, setBranchId] = useState('');

  // Step 2 - Investment
  const [assetCategory, setAssetCategory] = useState('');
  const [projectLocation, setProjectLocation] = useState('');
  const [plotSize, setPlotSize] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paymentType, setPaymentType] = useState('full');
  const [amountPaid, setAmountPaid] = useState('');
  const [programmePeriod, setProgrammePeriod] = useState('');

  // Step 3 - Banking
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [accHolder, setAccHolder] = useState('');
  const [accNumber, setAccNumber] = useState('');

  // Step 4 - Nominees
  const [nominees, setNominees] = useState<NomineeForm[]>([emptyNominee()]);

  // Step 5 - Documents
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);
  const pendingUpload = useRef<DocumentType | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Step 6 - Declaration
  const [declAccepted, setDeclAccepted] = useState(false);

  // Step 7 - Email verification code & signatures
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpSent, setOtpSent] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  // A changed email address needs a fresh code
  useEffect(() => { setOtpSent(false); setOtp(['', '', '', '', '', '']); }, [app?.emailAddress]);

  // Count down until another code can be sent
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (!token) return;
    branchesApi.getAll(token).then(setBranches).catch(() => {});
  }, [token]);

  // Resume a saved draft
  useEffect(() => {
    if (!token || !resumeId) return;
    applicationsApi.getById(resumeId, token)
      .then((a) => {
        if (a.status !== 'draft' && a.status !== 'rejected') {
          router.replace(`/clients/${a.id}`);
          return;
        }
        hydrate(a);
        setCurrentStep(Math.min(Math.max(a.currentStep || 1, 1), 7));
      })
      .catch((err) => setLoadError(errorMessage(err, 'Could not load application')))
      .finally(() => setHydrating(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, resumeId]);

  const hydrate = (a: Application) => {
    setApp(a);
    setOfficerName(a.officerName || '');
    setRegionalManager(a.regionalManagerName || '');
    setInvestorType(a.investorType);
    setJointName(a.jointInvestorName || '');
    setCompanyName(a.companyName || '');
    setOtherType(a.otherInvestorType || '');
    setFullName(a.fullName);
    setNicPassport(a.nicPassport);
    setDob(a.dateOfBirth ? String(a.dateOfBirth).slice(0, 10) : '');
    setNationality(a.nationality);
    setMobile(a.mobileNumber);
    setEmail(a.emailAddress || '');
    setAddress(a.residentialAddress || '');
    setOccupation(a.occupation || '');
    setBranchId(a.branch?.id || '');
    if (a.investment) {
      setAssetCategory(a.investment.assetCategory || '');
      setProjectLocation(a.investment.projectLocation || '');
      setPlotSize(a.investment.packagePlotSize || '');
      setTotalAmount(String(Number(a.investment.totalAmount) || ''));
      setPaymentType(a.investment.paymentType);
      setAmountPaid(String(Number(a.investment.amountPaid) || ''));
      setProgrammePeriod(a.investment.programmePeriod || '');
    }
    if (a.bankingDetail) {
      setBankName(a.bankingDetail.bankName || '');
      setBranchName(a.bankingDetail.branchName || '');
      setAccHolder(a.bankingDetail.accountHolderName || '');
      setAccNumber(a.bankingDetail.accountNumber || '');
    }
    if (a.nominees?.length) {
      setNominees(a.nominees.map((n) => ({
        fullName: n.fullName, relationship: n.relationship || '', nicPassport: n.nicPassport || '',
        mobileNumber: n.mobileNumber || '', profitPercentage: String(Number(n.profitPercentage) || ''),
      })));
    }
    setDeclAccepted(a.declarationAccepted);
  };

  const docOf = (type: DocumentType) => app?.documents?.find((d) => d.documentType === type);
  const isUploaded = (type: DocumentType) => docOf(type)?.status === 'uploaded';

  const nomineeShare = nominees.filter(n => n.fullName.trim()).reduce((s, n) => s + (parseFloat(n.profitPercentage) || 0), 0);

  /** Client-side checks so the officer sees problems before the server does. */
  const validate = (): string => {
    switch (currentStep) {
      case 1:
        if (investorType === 'joint' && !jointName.trim()) return 'Joint investor full name is required';
        if (investorType === 'company' && !companyName.trim()) return 'Company / institution name is required';
        if (investorType === 'other' && !otherType.trim()) return 'Specify the investor type';
        if (!fullName.trim()) return 'Full name is required';
        if (!nicPassport.trim()) return 'NIC / Passport is required';
        if (!MOBILE_RE.test(mobile.trim())) return 'Enter a valid mobile number';
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address (the verification code is sent there)';
        return '';
      case 2: {
        const total = parseFloat(totalAmount);
        if (!total || total <= 0) return 'Enter the total investment amount';
        if (paymentType === 'part') {
          const paid = parseFloat(amountPaid) || 0;
          if (paid <= 0 || paid > total) return 'Amount paid must be between 0 and the total amount';
        }
        return '';
      }
      case 4: {
        const filled = nominees.filter(n => n.fullName.trim());
        const badMobile = filled.findIndex(n => n.mobileNumber.trim() && !MOBILE_RE.test(n.mobileNumber.trim()));
        if (badMobile >= 0) return `Enter a valid mobile number for nominee ${badMobile + 1}`;
        if (filled.length && Math.abs(nomineeShare - 100) > 0.01) return `Nominee profit shares must add up to 100% (currently ${nomineeShare}%)`;
        return '';
      }
      case 5: {
        const missing = DOC_LIST.filter(d => d.required && !isUploaded(d.type)).map(d => d.name);
        return missing.length ? `Upload: ${missing.join(', ')}` : '';
      }
      case 6:
        return declAccepted ? '' : 'Accept the declaration to continue';
      case 7: {
        const missing = [
          ...(app?.emailVerified ? [] : ['email verification']),
          ...SIGNATURES.filter(s => !isUploaded(s.type)).map(s => s.label),
        ];
        return missing.length ? `Cannot submit yet. Missing: ${missing.join(', ')}` : '';
      }
      default:
        return '';
    }
  };

  const handleNext = async () => {
    if (!token) return;
    const problem = validate();
    if (problem) { setError(problem); return; }
    setError('');
    setLoading(true);
    try {
      let updated: Application | null = app;
      const personal = {
        officerName: officerName.trim(),
        regionalManagerName: regionalManager.trim(),
        investorType,
        // Only the field for the chosen type is kept; the others are cleared
        jointInvestorName: investorType === 'joint' ? jointName.trim() : '',
        companyName: investorType === 'company' ? companyName.trim() : '',
        otherInvestorType: investorType === 'other' ? otherType.trim() : '',
        fullName: fullName.trim(), nicPassport: nicPassport.trim(), dateOfBirth: dob || undefined,
        nationality, mobileNumber: mobile.trim(), emailAddress: email.trim(),
        residentialAddress: address, occupation, postalSameAsResidential: true, branchId: branchId || undefined,
      };
      if (currentStep === 1) {
        updated = app
          ? await applicationsApi.updatePersonal(app.id, personal, token)
          : await applicationsApi.create(personal, token);
        if (!app && updated) router.replace(`/clients/new?id=${updated.id}`, { scroll: false });
      } else if (!app) {
        throw new Error('Save personal details first');
      } else if (currentStep === 2) {
        updated = await applicationsApi.updateInvestment(app.id, {
          assetCategory, projectLocation, packagePlotSize: plotSize, programmePeriod,
          totalAmount: parseFloat(totalAmount), paymentType,
          amountPaid: paymentType === 'part' ? parseFloat(amountPaid) || 0 : undefined,
        }, token);
      } else if (currentStep === 3) {
        updated = await applicationsApi.updateBanking(app.id, { bankName, branchName, accountHolderName: accHolder, accountNumber: accNumber }, token);
      } else if (currentStep === 4) {
        updated = await applicationsApi.updateNominees(app.id, {
          nominees: nominees.filter(n => n.fullName.trim()).map((n, i) => ({
            ...n, nomineeNumber: i + 1, profitPercentage: parseFloat(n.profitPercentage) || 0,
          })),
        }, token);
      } else if (currentStep === 5) {
        updated = await applicationsApi.updateDocuments(app.id, {
          documents: DOC_LIST.filter(d => !d.required && !isUploaded(d.type)).map(d => ({
            documentType: d.type, documentName: d.name, status: 'pending',
          })),
        }, token);
      } else if (currentStep === 6) {
        updated = await applicationsApi.acceptDeclaration(app.id, token);
      } else if (currentStep === 7) {
        await applicationsApi.submit(app.id, token);
        toast('Application submitted for approval');
        router.push(`/clients/${app.id}`);
        return;
      }
      if (updated) setApp(updated);
      setCurrentStep(s => Math.min(s + 1, 7));
    } catch (err) {
      setError(errorMessage(err, 'Error saving'));
    } finally {
      setLoading(false);
    }
  };

  // ── Documents ──
  const pickFile = (type: DocumentType) => {
    pendingUpload.current = type;
    if (!fileInput.current) return;
    // Signatures are shown as images, so they can't be PDFs
    fileInput.current.accept = SIGNATURES.some(s => s.type === type) ? 'image/*' : 'image/*,application/pdf';
    fileInput.current.click();
  };

  const upload = async (type: DocumentType, file: Blob, name: string) => {
    if (!token || !app) return;
    setUploadingType(type);
    setError('');
    try {
      setApp(await applicationsApi.uploadDocument(app.id, type, file, name, token));
      toast('Uploaded');
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Upload failed'));
      return false;
    } finally {
      setUploadingType(null);
    }
  };

  const onFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    const type = pendingUpload.current;
    e.target.value = '';
    if (!chosen || !type) return;
    const file = await shrinkImage(chosen);
    if (file.size > MAX_UPLOAD_BYTES) { setError('File is larger than 4 MB'); return; }
    await upload(type, file, file.name);
  };

  const removeDoc = async (type: DocumentType) => {
    if (!token || !app) return;
    try {
      setApp(await applicationsApi.removeDocument(app.id, type, token));
    } catch (err) {
      setError(errorMessage(err, 'Could not remove file'));
    }
  };

  // ── Email verification code ──
  const sendOtp = async () => {
    if (!token || !app || resendIn > 0) return;
    setOtpBusy(true);
    setError('');
    try {
      const r = await applicationsApi.sendEmailCode(app.id, token);
      setOtpSent(true);
      setSentTo(r.sentTo);
      setResendIn(r.resendInSeconds);
      setOtp(['', '', '', '', '', '']);
      toast(`Code emailed to ${r.sentTo}`);
    } catch (err) {
      setError(errorMessage(err, 'Could not send the email'));
    } finally {
      setOtpBusy(false);
    }
  };

  const verifyOtp = async (code: string) => {
    if (!token || !app) return;
    setOtpBusy(true);
    setError('');
    try {
      setApp(await applicationsApi.verifyEmailCode(app.id, code, token));
      setOtpSent(false);
      toast('Email address verified');
    } catch (err) {
      setError(errorMessage(err, 'Verification failed'));
      setOtp(['', '', '', '', '', '']);
    } finally {
      setOtpBusy(false);
    }
  };

  const updateNominee = (i: number, field: keyof NomineeForm, value: string) => {
    setNominees(prev => prev.map((n, idx) => idx === i ? { ...n, [field]: value } : n));
  };

  const goBack = () => {
    setError('');
    if (currentStep > 1) setCurrentStep(s => s - 1);
    else if (!app && !showOverview) setShowOverview(true);
    else router.back();
  };

  // A new application starts with the logged-in officer's name
  useEffect(() => {
    if (!resumeId && !officerName && user) setOfficerName([user.firstName, user.lastName].filter(Boolean).join(' '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, resumeId]);

  // Reference box: the number is assigned by the server on first save, prefixed with the branch code
  const selectedBranch = app?.branch ?? branches.find(b => b.id === branchId) ?? null;
  const refPrefix = `${selectedBranch?.code || 'PGG'}-${new Date().getFullYear()}-`;
  const fullNameOf = (p?: { firstName?: string; lastName?: string } | null) => [p?.firstName, p?.lastName].filter(Boolean).join(' ');
  const boxOfficer = officerName.trim() || fullNameOf(app?.officer) || fullNameOf(user) || '-';
  const refDate = new Date(app?.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  /** One uploaded-file row (documents step and signatures). */
  const fileRow = (type: DocumentType, name: string, statusText: string, statusColor: string, icon: React.ReactNode, preview = false) => {
    const doc = docOf(type);
    const up = doc?.status === 'uploaded';
    const busy = uploadingType === type;
    return (
      <Paper variant="glassMd" key={type} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: '13px 14px' }}>
        <IconTile bg={up ? 'rgba(47,210,122,.14)' : 'rgba(255,255,255,.06)'} color={up ? 'var(--green-700)' : 'var(--ink-faint)'}>
          {up ? <CheckIcon size={16} /> : icon}
        </IconTile>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ fontSize: 13, fontWeight: 700 }}>{name}</Box>
          <Box sx={{ fontSize: 11, color: up ? 'var(--green-700)' : statusColor, fontWeight: 600, mt: 0.25, display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 0.5 }}>
            {up ? (
              <>
                Uploaded ·
                <Button variant="text" size="small" component="a" href={fileUrl(doc?.fileUrl)} target="_blank" rel="noreferrer" aria-label={`View ${name}`} sx={{ fontSize: 11 }}>View</Button>
                ·
                <Button variant="text" color="error" size="small" onClick={() => removeDoc(type)} aria-label={`Remove ${name}`} sx={{ fontSize: 11 }}>Remove</Button>
              </>
            ) : statusText}
          </Box>
        </Box>
        {preview && up && doc?.fileUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(doc.fileUrl, 'h_102')} alt={`${name} preview`} style={{ height: 34, maxWidth: 80, objectFit: 'contain', borderRadius: 6, background: '#fff' }} />
        )}
        <IconButton size="small" onClick={() => pickFile(type)} disabled={!!uploadingType} aria-label={`${up ? 'Replace' : 'Upload'} ${name}`}>
          {busy ? <CircularProgress size={14} thickness={5} /> : <UploadIcon size={15} />}
        </IconButton>
      </Paper>
    );
  };

  const setOtpDigit = (i: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const newOtp = [...otp]; newOtp[i] = val; setOtp(newOtp);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
    if (newOtp.every(Boolean)) verifyOtp(newOtp.join(''));
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1: return (
        <div className="field-grid" style={{ rowGap: 13 }}>
          <Box
            className="span-full"
            component="dl"
            aria-label="Application details"
            sx={{
              m: 0, p: '12px 16px', borderRadius: '14px', border: '1.5px dashed var(--green-600)',
              background: 'var(--green-tint)', display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.75, fontSize: 13.5,
              '& div': { display: 'flex', gap: 0.75, minWidth: 0 },
              '& dt': { color: 'var(--ink-soft)' }, '& dt::after': { content: '":"' },
              '& dd': { m: 0, fontWeight: 800, color: 'var(--ink)' },
            }}
          >
            <div>
              <dt>Ref</dt>
              <dd>{app ? app.referenceNumber : <>{refPrefix}<Box component="span" sx={{ color: 'var(--ink-faint)', fontWeight: 600 }} title="Assigned when you save this step">new</Box></>}</dd>
            </div>
            <div><dt>Branch</dt><dd>{selectedBranch?.name || 'Head Office'}</dd></div>
            <div><dt>Officer</dt><dd>{boxOfficer}</dd></div>
            <div><dt>Date</dt><dd>{refDate}</dd></div>
          </Box>
          <Field label="Officer Name" icon={<UserIcon />} placeholder="Enter officer name" autoComplete="off" value={officerName} onChange={e => setOfficerName(e.target.value)} />
          <Field label="Regional Manager Name" icon={<UserIcon />} placeholder="Enter regional manager name" autoComplete="off" value={regionalManager} onChange={e => setRegionalManager(e.target.value)} />
          <div className="span-full">
            <Segmented
              label="Investor Type"
              value={investorType}
              onChange={setInvestorType}
              options={['individual', 'joint', 'company', 'other'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
            />
          </div>
          {investorType === 'joint' && (
            <div className="span-full">
              <Field label="Joint Investor Full Name" required placeholder="e.g. Amara Perera" autoComplete="off" value={jointName} onChange={e => setJointName(e.target.value)} />
            </div>
          )}
          {investorType === 'company' && (
            <div className="span-full">
              <Field label="Company / Institution Name" required placeholder="e.g. Perera Holdings (Pvt) Ltd" autoComplete="off" value={companyName} onChange={e => setCompanyName(e.target.value)} />
            </div>
          )}
          {investorType === 'other' && (
            <div className="span-full">
              <Field label="Specify Investor Type" required placeholder="e.g. Trust / Foundation" autoComplete="off" value={otherType} onChange={e => setOtherType(e.target.value)} />
            </div>
          )}
          <Field label="Full Name" required icon={<UserIcon />} placeholder="Enter full name" autoComplete="off" value={fullName} onChange={e => setFullName(e.target.value)} />
          <Field label="NIC / Passport" required icon={<CardIcon />} placeholder="Enter NIC or Passport" autoComplete="off" value={nicPassport} onChange={e => setNicPassport(e.target.value)} />
          <Field label="Date of Birth" icon={<CalendarIcon />} type="date" htmlInput={{ max: new Date().toISOString().slice(0, 10) }} value={dob} onChange={e => setDob(e.target.value)} />
          <Segmented
            label="Nationality"
            value={nationality}
            onChange={setNationality}
            options={[{ value: 'sinhala', label: 'Sinhala' }, { value: 'islam', label: 'Islam' }]}
          />
          <Field label="Mobile Number" required icon={<PhoneIcon />} type="tel" autoComplete="off" placeholder="+94 7X XXX XXXX" value={mobile} onChange={e => setMobile(e.target.value)} />
          <Field label="Email Address" required helperText="The verification code is sent here" icon={<MailIcon />} type="email" autoComplete="off" placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          <Field label="Residential Address" icon={<PinIcon />} placeholder="Enter address" autoComplete="off" value={address} onChange={e => setAddress(e.target.value)} />
          <Field label="Occupation" placeholder="Enter occupation" autoComplete="off" value={occupation} onChange={e => setOccupation(e.target.value)} />
          <div className="span-full">
            <Select
              id="wizard-branch"
              label="Branch"
              icon={<PinIcon />}
              value={branchId}
              onChange={setBranchId}
              disabled={!!app}
              options={[{ value: '', label: 'Head Office' }, ...branches.map(b => ({ value: b.id, label: b.name }))]}
            />
          </div>
        </div>
      );
      case 2: return (
        <div className="field-grid" style={{ rowGap: 13 }}>
          <Field label="Asset Category" placeholder="e.g. Land, Property" value={assetCategory} onChange={e => setAssetCategory(e.target.value)} />
          <Field label="Project Location" icon={<PinIcon />} placeholder="e.g. Kandy" value={projectLocation} onChange={e => setProjectLocation(e.target.value)} />
          <Field label="Package / Plot Size" placeholder="e.g. 10 perches" value={plotSize} onChange={e => setPlotSize(e.target.value)} />
          <Field label="Programme Period" icon={<CalendarIcon />} placeholder="e.g. 24 months" value={programmePeriod} onChange={e => setProgrammePeriod(e.target.value)} />
          <div className="span-full">
            <Field label="Total Investment Amount (Rs.)" required icon={<CardIcon />} type="number" htmlInput={{ inputMode: 'decimal', min: 0 }} placeholder="500000" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} />
          </div>
          <div className="span-full">
            <Segmented
              label="Payment Type"
              value={paymentType}
              onChange={setPaymentType}
              options={[{ value: 'full', label: 'Full Payment' }, { value: 'part', label: 'Part Payment' }]}
            />
          </div>
          {paymentType === 'part' && (
            <div className="span-full">
              <Field label="Amount Paid (Rs.)" required icon={<CardIcon />} type="number" htmlInput={{ inputMode: 'decimal', min: 0 }} placeholder="250000" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />
              {totalAmount && amountPaid && (
                <InfoStrip sx={{ mt: 1.25, mb: 0 }}>
                  <span aria-hidden>📋</span>
                  <span>Balance: <strong>{money(parseFloat(totalAmount) - parseFloat(amountPaid))}</strong></span>
                </InfoStrip>
              )}
            </div>
          )}
        </div>
      );
      case 3: return (
        <div className="field-grid" style={{ rowGap: 13 }}>
          <Field label="Bank Name" placeholder="e.g. Bank of Ceylon" value={bankName} onChange={e => setBankName(e.target.value)} />
          <Field label="Branch" icon={<PinIcon />} placeholder="Branch name" value={branchName} onChange={e => setBranchName(e.target.value)} />
          <Field label="Account Holder Name" icon={<UserIcon />} placeholder="Full name" value={accHolder} onChange={e => setAccHolder(e.target.value)} />
          <Field label="Account Number" icon={<CardIcon />} htmlInput={{ inputMode: 'numeric' }} placeholder="Enter account number" value={accNumber} onChange={e => setAccNumber(e.target.value)} />
        </div>
      );
      case 4: return (
        <div>
          {nominees.map((n, i) => (
            <Paper variant="glassMd" key={i} component="fieldset" sx={{ p: '14px 14px 4px', mb: 1.75, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
                <Box component="legend" sx={{ float: 'left', fontSize: 13, fontWeight: 800, color: 'var(--green-700)' }}>Nominee {i + 1}</Box>
                {nominees.length > 1 && (
                  <Button variant="text" color="error" size="small" onClick={() => setNominees(nominees.filter((_, idx) => idx !== i))} aria-label={`Remove nominee ${i + 1}`}>Remove</Button>
                )}
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, pb: 1.25, clear: 'both' }}>
                <Field label="Full Name" placeholder="Nominee name" value={n.fullName} onChange={e => updateNominee(i, 'fullName', e.target.value)} />
                <div className="field-pair" style={{ gap: 10 }}>
                  <Field label="Relationship" placeholder="e.g. Spouse" value={n.relationship} onChange={e => updateNominee(i, 'relationship', e.target.value)} />
                  <Field label="Profit %" type="number" htmlInput={{ inputMode: 'decimal', min: 0, max: 100 }} placeholder="25" value={n.profitPercentage} onChange={e => updateNominee(i, 'profitPercentage', e.target.value)} />
                </div>
                <div className="field-pair" style={{ gap: 10 }}>
                  <Field label="NIC / Passport" placeholder="NIC number" value={n.nicPassport} onChange={e => updateNominee(i, 'nicPassport', e.target.value)} />
                  <Field label="Mobile" type="tel" placeholder="+94 7X…" value={n.mobileNumber} onChange={e => updateNominee(i, 'mobileNumber', e.target.value)} />
                </div>
              </Box>
            </Paper>
          ))}
          <InfoStrip sx={{ mb: 1.5 }}>
            <span aria-hidden>📋</span>
            <span>Total profit share: <strong style={{ color: Math.abs(nomineeShare - 100) < 0.01 ? 'var(--green-700)' : 'var(--orange-600)' }}>{nomineeShare}%</strong> of 100%. Leave names empty to skip nominees.</span>
          </InfoStrip>
          {nominees.length < 4 && (
            <Button variant="outlined" fullWidth onClick={() => setNominees([...nominees, emptyNominee()])} sx={{ mt: 0.5 }}>+ Add Nominee</Button>
          )}
        </div>
      );
      case 5: return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {DOC_LIST.map(d => fileRow(d.type, d.name, d.required ? 'Required' : 'Optional', d.required ? 'var(--orange-600)' : 'var(--ink-soft)', <FileIcon size={16} />))}
          <Box sx={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>JPG, PNG, WEBP, HEIC or PDF · up to 4 MB. On a phone you can take a photo directly.</Box>
        </Box>
      );
      case 6: return (
        <div>
          <Paper variant="glassMd" tabIndex={0} role="region" aria-label="Declaration" sx={{ p: 2, fontSize: 12.5, lineHeight: 1.7, color: 'var(--ink-soft)', maxHeight: 230, overflowY: 'auto', mb: 2, '& p + p': { mt: 1 }, '&:focus-visible': { outline: '2px solid var(--green-700)', outlineOffset: 2 } }}>
            <p><strong>DECLARATION</strong></p>
            <p>I/We hereby declare that the information provided in this application form is true, correct, and complete to the best of my/our knowledge.</p>
            <p>I/We understand that any false statement or misrepresentation of facts may result in the rejection of this application.</p>
            <p>I/We agree to abide by the terms and conditions of Prestige Glamour Group (PGG) as outlined in the investment agreement.</p>
            <p>I/We confirm that the source of funds used for this investment is legitimate and lawfully obtained.</p>
            <p>I/We authorize PGG to verify any information provided in this application with relevant authorities.</p>
          </Paper>
          <FormControlLabel
            control={<Checkbox checked={declAccepted} onChange={(e) => setDeclAccepted(e.target.checked)} />}
            label="I have read and agree to the declaration, terms & conditions of Prestige Glamour Group"
            sx={{ alignItems: 'flex-start', mx: 0, gap: 0.5, '& .MuiCheckbox-root': { mt: -0.75 }, '& .MuiFormControlLabel-label': { fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.5 } }}
          />
        </div>
      );
      case 7: return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
          {/* Email verification */}
          {app?.emailVerified ? (
            <Paper variant="glassMd" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: '13px 14px' }}>
              <IconTile><CheckIcon size={16} /></IconTile>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontSize: 13, fontWeight: 700 }}>Email Verified</Box>
                <Box sx={{ fontSize: 11, color: 'var(--green-700)', fontWeight: 600, overflowWrap: 'anywhere' }}>{app.emailAddress}</Box>
              </Box>
            </Paper>
          ) : !otpSent ? (
            <Paper variant="glass" sx={{ p: 2.25, textAlign: 'center' }}>
              <Box sx={{ color: 'var(--green-700)', display: 'flex', justifyContent: 'center' }}><ShieldIcon size={40} /></Box>
              <Box sx={{ fontSize: 15, fontWeight: 800, mt: 1.25 }}>Email Verification Required</Box>
              <Box sx={{ fontSize: 12.5, color: 'var(--ink-soft)', mt: 0.75 }}>
                A 6-digit code will be emailed to the client. Ask them for it to confirm their email address.
              </Box>
              <Box sx={{ fontSize: 13, fontWeight: 700, mt: 1.25, overflowWrap: 'anywhere' }}>{app?.emailAddress || email || 'No email address'}</Box>
              <Button variant="contained" fullWidth sx={{ mt: 2 }} onClick={sendOtp} loading={otpBusy} disabled={resendIn > 0 || !(app?.emailAddress || email)} startIcon={resendIn > 0 ? undefined : <MailIcon size={16} />}>
                {resendIn > 0 ? `Send again in ${resendIn}s` : 'Send Code by Email'}
              </Button>
              <Box sx={{ fontSize: 11.5, color: 'var(--ink-soft)', mt: 1.25 }}>Wrong address? Go back to Personal Details to change it.</Box>
            </Paper>
          ) : (
            <Paper variant="glass" sx={{ p: 2.75, textAlign: 'center' }}>
              <Box aria-hidden sx={{ fontSize: 30, mb: 1 }}>✉️</Box>
              <Box sx={{ fontSize: 15, fontWeight: 800 }}>Enter Email Code</Box>
              <Box sx={{ fontSize: 12.5, color: 'var(--ink-soft)', mt: 0.75, overflowWrap: 'anywhere' }}>
                Sent to <strong>{sentTo || app?.emailAddress}</strong>. It expires in 10 minutes. Ask the client to check their spam folder too.
              </Box>
              <Box role="group" aria-label="6-digit email code" sx={{ display: 'flex', justifyContent: 'center', gap: { xs: '5px', sm: 1 }, my: 2.5 }}>
                {otp.map((digit, i) => (
                  <InputBase
                    key={i}
                    inputRef={(el: HTMLInputElement | null) => { otpRefs.current[i] = el; }}
                    value={digit}
                    disabled={otpBusy}
                    slotProps={{ input: { maxLength: 1, inputMode: 'numeric', autoComplete: i === 0 ? 'one-time-code' : 'off', 'aria-label': `Code digit ${i + 1}` } }}
                    sx={{
                      flex: '1 1 0', minWidth: 0, maxWidth: 46, height: 52, borderRadius: '13px', border: '1px solid var(--edge)',
                      background: 'var(--glass)', backdropFilter: 'blur(14px)', fontSize: 20, fontWeight: 800, color: 'var(--ink)',
                      transition: 'border-color .2s ease, box-shadow .2s ease, transform .15s ease',
                      '& input': { textAlign: 'center', p: 0, height: '100%' },
                      '&.Mui-focused': { borderColor: 'var(--green-700)', boxShadow: '0 0 0 4px rgba(47,210,122,.16), 0 0 24px -6px rgba(47,210,122,.5)', transform: 'translateY(-2px)' },
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                      if (pasted.length === 6) { e.preventDefault(); setOtp(pasted.split('')); verifyOtp(pasted); }
                    }}
                    onChange={(e) => setOtpDigit(i, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
                    }}
                  />
                ))}
              </Box>
              <Box sx={{ fontSize: 12, color: 'var(--ink-soft)' }} aria-live="polite">
                Didn&apos;t receive it?{' '}
                {resendIn > 0 ? <span>Resend in {resendIn}s</span> : (
                  <Button variant="text" size="small" onClick={sendOtp} disabled={otpBusy} sx={{ fontSize: 12 }}>Resend code</Button>
                )}
              </Box>
            </Paper>
          )}

          {/* Signatures */}
          {SIGNATURES.map(s => fileRow(s.type, s.label, 'Required', 'var(--orange-600)', <EditIcon size={16} />, true))}
          <Box sx={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>Upload a photo or scan of each signature · JPG, PNG, WEBP or HEIC. On a phone you can take a photo directly.</Box>
        </Box>
      );
      default: return null;
    }
  };

  if (hydrating) return <Loading />;

  // A draft that can't be opened (missing, or another officer's) shows only the error, not an empty form
  if (loadError) return (
    <div className="mobile-container" style={{ padding: '14px 20px' }}>
      <BackButton onClick={() => router.replace('/clients')} />
      <Box sx={{ mt: 2 }}><ErrorBox>{loadError}</ErrorBox></Box>
    </div>
  );

  if (showOverview && !app) return (
    <div className="mobile-container" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'radial-gradient(120% 220px at 20% 0, rgba(47,210,122,.14), transparent 70%)' }}>
      <Box sx={{ p: '14px 20px 6px' }}>
        <BackButton onClick={() => router.back()} />
      </Box>
      <Box sx={{ p: '10px 20px 0' }}>
        <Box sx={{ fontSize: 13, fontWeight: 800, color: 'var(--green-700)' }}>Step 1 of 7</Box>
        <Box component="h1" sx={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.2, mt: 0.25 }}>{STEPS[0].title}</Box>
        <Box sx={{ fontSize: 14, color: 'var(--ink-soft)', mt: 0.5 }}>{STEPS[0].sub}</Box>
      </Box>
      <Box component="ol" aria-label="Application steps" sx={{ listStyle: 'none', m: 0, p: '22px 20px 0', flex: 1 }}>
        {STEPS.map((s, i) => {
          const active = i === 0;
          return (
            <Box
              component="li"
              key={s.num}
              aria-current={active ? 'step' : undefined}
              sx={{
                position: 'relative', display: 'flex', alignItems: 'center', gap: 2, pb: i < STEPS.length - 1 ? 3 : 0,
                // Connector line between the dots
                ...(i < STEPS.length - 1 && { '&::after': { content: '""', position: 'absolute', left: 19, top: 42, bottom: 2, width: 2, background: 'var(--line)' } }),
              }}
            >
              <Box sx={{
                width: 40, height: 40, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, fontWeight: 800,
                ...(active
                  ? { border: '2px solid var(--green-600)', color: 'var(--green-700)', background: 'var(--green-tint)', boxShadow: '0 0 0 6px var(--green-tint)' }
                  : { border: '2px solid var(--line)', color: 'var(--ink-faint)', background: 'var(--glass)' }),
              }}>{s.num}</Box>
              <Box sx={{ fontSize: 16, fontWeight: 800, color: active ? 'var(--ink)' : 'var(--ink-faint)' }}>{s.title}</Box>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ p: '16px 20px 20px', position: 'sticky', bottom: 0, background: 'linear-gradient(transparent, var(--bg) 30%)' }}>
        <Button variant="contained" fullWidth onClick={() => setShowOverview(false)}>Get Started</Button>
      </Box>
    </div>
  );

  return (
    <div className="mobile-container" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'radial-gradient(120% 220px at 20% 0, rgba(47,210,122,.14), transparent 70%)' }}>
      <input ref={fileInput} type="file" accept="image/*,application/pdf" hidden onChange={onFileChosen} />

      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: '14px 20px 6px' }}>
        <BackButton onClick={goBack} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box component="h1" sx={{ fontSize: 18, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{app ? app.fullName : 'New Client'}</Box>
          <Box sx={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>{app ? app.referenceNumber : 'New application'}</Box>
        </Box>
        <Box component="span" sx={{ fontSize: 12, fontWeight: 800, color: 'var(--green-700)' }}>{Math.round((currentStep / 7) * 100)}%</Box>
      </Box>

      {/* Progress bar */}
      <LinearProgress variant="determinate" value={(currentStep / 7) * 100} aria-label="Application progress" sx={{ m: '8px 20px', '& .MuiLinearProgress-bar': { transition: 'transform .4s cubic-bezier(.22,.61,.36,1)' } }} />

      {/* Stepper */}
      <Stepper activeStep={currentStep - 1} alternativeLabel sx={{ px: { xs: 1, sm: 2 }, pt: 1 }}>
        {STEPS.map(s => (
          <Step key={s.num}>
            <StepLabel slots={{ stepIcon: WizardStepIcon }} sx={{ '& .MuiStepLabel-label': { display: { xs: 'none', sm: 'block' } } }}>{s.title}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Step title */}
      <Box sx={{ p: '16px 20px 0' }}>
        <Box sx={{ fontSize: 13, fontWeight: 800, color: 'var(--green-700)' }}>Step {currentStep} of 7</Box>
        <Box component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.2, mt: 0.25 }}>{STEPS[currentStep - 1].heading || STEPS[currentStep - 1].title}</Box>
      </Box>

      {/* Step content */}
      <Box sx={{ flex: 1, p: '14px 20px 22px' }}>
        {app?.status === 'rejected' && app.rejectionReason && <ErrorBox>Rejected: {app.rejectionReason}</ErrorBox>}
        <ErrorBox>{error}</ErrorBox>
        {renderStep()}
      </Box>

      {/* Bottom buttons */}
      <Box sx={{ p: '10px 20px 20px', display: 'flex', gap: 1.5, position: 'sticky', bottom: 0, background: 'linear-gradient(transparent, var(--bg) 30%)', zIndex: 2 }}>
        {currentStep > 1 && (
          <Button variant="outlined" sx={{ flex: 0.4 }} onClick={goBack}>Back</Button>
        )}
        <Button variant="contained" sx={{ flex: 1 }} onClick={handleNext} loading={loading} disabled={!!uploadingType}>
          {currentStep === 7 ? 'Submit Application' : 'Save & Continue'}
        </Button>
      </Box>
    </div>
  );
}

/** Numbered step dot (the old .step-dot): done, current and upcoming states. */
function WizardStepIcon({ active, completed, icon }: StepIconProps) {
  return (
    <Box
      sx={{
        width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11.5, fontWeight: 800, transition: 'all .3s ease', position: 'relative', zIndex: 1,
        ...(completed
          ? { background: 'var(--green-700)', border: '2px solid var(--green-700)', color: 'var(--on)' }
          : active
            ? { background: 'var(--bg)', backgroundImage: 'linear-gradient(rgba(47,210,122,.2), rgba(47,210,122,.2))', border: '2px solid var(--green-600)', color: 'var(--green-700)', boxShadow: '0 0 0 4px var(--green-tint)' }
            : { background: 'var(--bg)', border: '2px solid var(--line)', color: 'var(--ink-faint)' }),
      }}
    >
      {completed ? <CheckIcon size={12} /> : icon}
    </Box>
  );
}
