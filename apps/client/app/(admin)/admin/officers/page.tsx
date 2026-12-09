'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { imageUrl, officersApi } from '@/lib/api';
import { getInitials } from '@/lib/format';
import { errorMessage, useToast } from '@/lib/toast';
import type { OfficerOverview } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Paper from '@mui/material/Paper';
import { Badge, EmptyState, ErrorBox, Field, Loading, PageHeader, PasswordField, UserAvatar } from '@/components/ui';
import { SearchIcon, CheckCircleIcon, UserIcon, MailIcon, LockIcon, PinIcon, PhoneIcon, CalendarIcon } from '@/components/icons';

const emptyForm = { firstName: '', lastName: '', email: '', password: '', territory: '' };
const emptyEdit = { firstName: '', lastName: '', email: '', phone: '', territory: '', dob: '', bio: '' };

export default function AdminOfficersPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [officers, setOfficers] = useState<OfficerOverview[] | null>(null);
  const [error, setError] = useState('');

  // Add officer
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Per-card actions
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Edit officer
  const [editId, setEditId] = useState<string | null>(null);
  const [edit, setEdit] = useState(emptyEdit);
  const [editError, setEditError] = useState('');

  const load = useCallback((term: string) => {
    if (!token) return;
    officersApi.overview(term, token)
      .then((o) => { setOfficers(o); setError(''); })
      .catch((err) => { setOfficers([]); setError(errorMessage(err, 'Could not load officers')); });
  }, [token]);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  const addOfficer = async () => {
    if (!token) return;
    if (!form.firstName.trim() || !form.lastName.trim()) { setFormError('First and last name are required'); return; }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) { setFormError('Enter a valid email address'); return; }
    if (form.password.length < 8) { setFormError('Password must be at least 8 characters'); return; }
    setSaving(true);
    setFormError('');
    try {
      await officersApi.create({ ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim() }, token);
      toast(`Officer ${form.firstName} added. Share the login details with them.`);
      setForm(emptyForm);
      setShowAdd(false);
      load(search.trim());
    } catch (err) {
      setFormError(errorMessage(err, 'Could not add officer'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (o: OfficerOverview) => {
    if (!token) return;
    setBusyId(o.id);
    try {
      await officersApi.setStatus(o.id, !o.isActive, token);
      setOfficers((prev) => prev?.map((x) => (x.id === o.id ? { ...x, isActive: !o.isActive } : x)) ?? null);
      toast(o.isActive ? `${o.firstName} deactivated` : `${o.firstName} activated`);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (o: OfficerOverview) => {
    if (!token) return;
    if (newPassword.length < 8) { toast('Password must be at least 8 characters', 'error'); return; }
    setBusyId(o.id);
    try {
      await officersApi.resetPassword(o.id, newPassword, token);
      toast(`Password reset for ${o.firstName}`);
      setResetId(null);
      setNewPassword('');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (o: OfficerOverview) => {
    setEdit({
      firstName: o.firstName, lastName: o.lastName, email: o.email, phone: o.phone || '',
      territory: o.territory || '', dob: o.dob?.slice(0, 10) || '', bio: o.bio || '',
    });
    setEditError('');
    setResetId(null);
    setEditId(o.id);
  };

  const saveEdit = async (o: OfficerOverview) => {
    if (!token) return;
    if (!edit.firstName.trim() || !edit.lastName.trim()) { setEditError('First and last name are required'); return; }
    if (!/^\S+@\S+\.\S+$/.test(edit.email.trim())) { setEditError('Enter a valid email address'); return; }
    if (edit.phone.trim() && !/^\+?[0-9 ]{7,20}$/.test(edit.phone.trim())) { setEditError('Enter a valid phone number'); return; }
    setBusyId(o.id);
    setEditError('');
    try {
      await officersApi.update(o.id, {
        firstName: edit.firstName.trim(),
        lastName: edit.lastName.trim(),
        email: edit.email.trim(),
        territory: edit.territory.trim(),
        phone: edit.phone.trim() || null,
        dob: edit.dob || null,
        bio: edit.bio.trim() || null,
      }, token);
      toast(`${edit.firstName.trim()}'s details updated`);
      setEditId(null);
      load(search.trim());
    } catch (err) {
      setEditError(errorMessage(err, 'Could not update officer'));
    } finally {
      setBusyId(null);
    }
  };

  const editField = (key: keyof typeof emptyEdit, label: string, Icon: typeof UserIcon | null, type = 'text') => (
    <Field
      id={`edit-${key}`}
      label={label}
      required={label.endsWith('*')}
      icon={Icon ? <Icon /> : undefined}
      type={type}
      value={edit[key]}
      onChange={e => setEdit({ ...edit, [key]: e.target.value })}
      autoComplete="off"
      htmlInput={type === 'date' ? { max: new Date().toISOString().slice(0, 10) } : undefined}
    />
  );

  const field = (key: keyof typeof emptyForm, label: string, Icon: typeof UserIcon, type = 'text') => {
    const Comp = type === 'password' ? PasswordField : Field;
    return (
      <Comp
        id={`officer-${key}`}
        label={label.replace(/ \*$/, '')}
        required={label.endsWith('*')}
        icon={<Icon />}
        type={type === 'password' ? undefined : type}
        value={form[key]}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        autoComplete={type === 'password' ? 'new-password' : 'off'}
      />
    );
  };

  const editing = officers?.find((o) => o.id === editId) ?? null;
  const resetting = officers?.find((o) => o.id === resetId) ?? null;

  return (
    <div>
      <PageHeader
        title="Marketing Officers"
        subtitle="Manage your field officers and their performance"
        action={<Button variant="contained" size="small" onClick={() => { setFormError(''); setShowAdd(true); }}>+ Add Officer</Button>}
      />

      <Field
        type="search"
        icon={<SearchIcon />}
        placeholder="Search name, email, territory..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        htmlInput={{ 'aria-label': 'Search officers' }}
        sx={{ maxWidth: { sm: 360 }, mb: 2 }}
      />

      <ErrorBox>{error}</ErrorBox>

      {officers === null ? <Loading /> : officers.length === 0 ? (
        !error && <Paper variant="glass"><EmptyState>No officers found.</EmptyState></Paper>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))', gap: 2 }}>
          {officers.map((o, i) => (
            <Paper variant="glass" key={o.id} className="stagger-item" style={{ animationDelay: `${Math.min(i, 10) * 0.07}s` }} sx={{ p: 2.5, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.75, opacity: o.isActive ? 1 : 0.75 }}>
                <UserAvatar size={44} src={o.imgUrl ? imageUrl(o.imgUrl, 'c_fill,g_face,w_120,h_120') : undefined} sx={{ fontSize: 14 }}>
                  {getInitials(`${o.firstName} ${o.lastName}`)}
                </UserAvatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <span className="clamp-2" style={{ fontSize: 14.5, fontWeight: 700 }}>{o.firstName} {o.lastName}</span>
                    {o.isActive && <span style={{ display: 'flex', flexShrink: 0, color: 'var(--green-700)' }}><CheckCircleIcon size={14} /></span>}
                  </Box>
                  <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mt: 0.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={o.email}>{o.email}</Box>
                </Box>
                <Badge tone={o.isActive ? 'verified' : 'rejected'}>{o.isActive ? 'Active' : 'Inactive'}</Badge>
              </Box>
              <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mb: o.phone ? 0.5 : 1.5 }}>Territory: <strong style={{ color: 'var(--ink)' }}>{o.territory || '-'}</strong></Box>
              {o.phone && <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mb: 1.5 }}>Mobile: <strong style={{ color: 'var(--ink)' }}>{o.phone}</strong></Box>}
              <Box sx={{ display: 'flex', gap: 0.25, borderTop: '1px solid var(--line)', pt: 1.5 }}>
                {[
                  { label: 'Total', value: o.stats.total },
                  { label: 'Verified', value: o.stats.verified },
                  { label: 'Pending', value: o.stats.pending },
                  { label: 'Drafts', value: o.stats.drafts },
                ].map(s => (
                  <Box key={s.label} sx={{ flex: 1, textAlign: 'center' }}>
                    <Box sx={{ fontSize: 17, fontWeight: 800, color: 'var(--green-700)' }}>{s.value}</Box>
                    <Box sx={{ fontSize: 10.5, color: 'var(--ink-soft)', fontWeight: 700, mt: 0.25 }}>{s.label}</Box>
                  </Box>
                ))}
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1.5, ml: -0.75 }}>
                <Button variant="text" size="small" onClick={() => startEdit(o)} disabled={busyId === o.id} aria-label={`Edit ${o.firstName} ${o.lastName}`}>Edit</Button>
                <Button variant="text" size="small" color={o.isActive ? 'error' : 'primary'} onClick={() => toggleActive(o)} loading={busyId === o.id && editId !== o.id && resetId !== o.id}>
                  {o.isActive ? 'Deactivate' : 'Activate'}
                </Button>
                <Button variant="text" size="small" color="inherit" onClick={() => { setEditId(null); setResetId(o.id); setNewPassword(''); }}>Reset Password</Button>
              </Box>
            </Paper>
          ))}
        </Box>
      )}

      {/* Add officer */}
      <Dialog open={showAdd} onClose={() => !saving && setShowAdd(false)} aria-labelledby="add-officer-title" fullWidth maxWidth="sm">
        <Box component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); addOfficer(); }}>
          <DialogTitle id="add-officer-title">New Officer</DialogTitle>
          <DialogContent>
            <ErrorBox>{formError}</ErrorBox>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))', gap: '13px' }}>
              {field('firstName', 'First Name *', UserIcon)}
              {field('lastName', 'Last Name *', UserIcon)}
              {field('email', 'Email (login) *', MailIcon, 'email')}
              {field('password', 'Temporary Password *', LockIcon, 'password')}
              {field('territory', 'Territory', PinIcon)}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" size="small" onClick={() => setShowAdd(false)} disabled={saving}>Cancel</Button>
            <Button variant="contained" size="small" type="submit" loading={saving}>Create Officer</Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Edit officer */}
      <Dialog open={!!editing} onClose={() => !busyId && setEditId(null)} aria-labelledby="edit-officer-title" fullWidth maxWidth="sm">
        {editing && (
          <Box component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); saveEdit(editing); }}>
            <DialogTitle id="edit-officer-title">Edit {editing.firstName} {editing.lastName}</DialogTitle>
            <DialogContent>
              <ErrorBox>{editError}</ErrorBox>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))', gap: '13px' }}>
                {editField('firstName', 'First Name *', UserIcon)}
                {editField('lastName', 'Last Name *', UserIcon)}
                {editField('email', 'Email (login) *', MailIcon, 'email')}
                {editField('phone', 'Mobile Number', PhoneIcon, 'tel')}
                {editField('territory', 'Territory', PinIcon)}
                {editField('dob', 'Date of Birth', CalendarIcon, 'date')}
              </Box>
              <Field id="edit-bio" label="Bio" multiline minRows={3} htmlInput={{ maxLength: 300 }} value={edit.bio} onChange={e => setEdit({ ...edit, bio: e.target.value })} sx={{ mt: '13px' }} />
            </DialogContent>
            <DialogActions>
              <Button variant="outlined" size="small" onClick={() => setEditId(null)} disabled={busyId === editing.id}>Cancel</Button>
              <Button variant="contained" size="small" type="submit" loading={busyId === editing.id}>Save Changes</Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>

      {/* Reset password */}
      <Dialog open={!!resetting} onClose={() => !busyId && (setResetId(null), setNewPassword(''))} aria-labelledby="reset-title" fullWidth maxWidth="xs">
        {resetting && (
          <Box component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); resetPassword(resetting); }}>
            <DialogTitle id="reset-title">Reset password for {resetting.firstName}</DialogTitle>
            <DialogContent>
              <PasswordField id="reset-password" label="New password" autoFocus icon={<LockIcon />} autoComplete="new-password" placeholder="At least 8 characters" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            </DialogContent>
            <DialogActions>
              <Button variant="outlined" size="small" onClick={() => { setResetId(null); setNewPassword(''); }}>Cancel</Button>
              <Button variant="contained" size="small" type="submit" loading={busyId === resetting.id}>Set Password</Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>
    </div>
  );
}
