'use client';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { authApi, healthApi, imageUrl } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import { errorMessage, useToast } from '@/lib/toast';
import { MAX_UPLOAD_BYTES, shrinkImage } from '@/lib/image';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import { Badge, ErrorBox, Field, PageHeader, PasswordField, UserAvatar } from '@/components/ui';
import type { SessionUser } from '@/lib/types';
import { MoonIcon, ShieldIcon, SettingsIcon, LockIcon, UserIcon, PhoneIcon, CalendarIcon, CameraIcon } from '@/components/icons';


/** Keeps the stored session in step with what /auth/me returns. */
const profileFields = (me: SessionUser): Partial<SessionUser> => ({
  firstName: me.firstName, lastName: me.lastName, phone: me.phone, dob: me.dob, bio: me.bio, imgUrl: me.imgUrl,
});

export default function AdminSettingsPage() {
  const { user, token, updateUser } = useAuth();
  const toast = useToast();
  const { theme, toggle } = useTheme();
  const darkMode = theme === 'dark';

  const [health, setHealth] = useState<{ api: boolean; db: boolean } | null>(null);

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dob, setDob] = useState(user?.dob?.slice(0, 10) || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    healthApi.check()
      .then((h) => setHealth({ api: true, db: h.database === 'up' }))
      .catch(() => setHealth({ api: false, db: false }));
  }, []);

  useEffect(() => {
    if (!token) return;
    authApi.me(token).then((me) => {
      updateUser(profileFields(me));
      setFirstName(me.firstName || '');
      setLastName(me.lastName || '');
      setPhone(me.phone || '');
      setDob(me.dob?.slice(0, 10) || '');
      setBio(me.bio || '');
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const saveProfile = async () => {
    if (!token) return;
    if (!firstName.trim() || !lastName.trim()) { setProfileError('First and last name are required'); return; }
    if (phone.trim() && !/^\+?[0-9 ]{7,20}$/.test(phone.trim())) { setProfileError('Enter a valid phone number'); return; }
    setSavingProfile(true);
    setProfileError('');
    try {
      const me = await authApi.updateMe({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || null,
        dob: dob || null,
        bio: bio.trim() || null,
      }, token);
      updateUser(profileFields(me));
      toast('Profile updated');
    } catch (err) {
      setProfileError(errorMessage(err, 'Could not update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const onPhotoChosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen || !token) return;
    if (!/^image\/(jpeg|png|webp)$/.test(chosen.type)) { setProfileError('Choose a JPG, PNG or WEBP image'); return; }
    setPhotoBusy(true);
    setProfileError('');
    try {
      const file = await shrinkImage(chosen);
      if (file.size > MAX_UPLOAD_BYTES) { setProfileError('Photo must be 4 MB or smaller'); return; }
      const me = await authApi.uploadPhoto(file, file.name, token);
      updateUser({ imgUrl: me.imgUrl });
      toast('Photo updated');
    } catch (err) {
      setProfileError(errorMessage(err, 'Could not upload photo'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    if (!token) return;
    setPhotoBusy(true);
    setProfileError('');
    try {
      const me = await authApi.removePhoto(token);
      updateUser({ imgUrl: me.imgUrl });
      toast('Photo removed');
    } catch (err) {
      setProfileError(errorMessage(err, 'Could not remove photo'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const savePassword = async () => {
    if (!token) return;
    if (newPw.length < 8) { setPwError('New password must be at least 8 characters'); return; }
    if (newPw !== confirmPw) { setPwError('Passwords do not match'); return; }
    setSavingPw(true);
    setPwError('');
    try {
      await authApi.changePassword(currentPw, newPw, token);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      toast('Password changed');
    } catch (err) {
      setPwError(errorMessage(err, 'Could not change password'));
    } finally {
      setSavingPw(false);
    }
  };

  const statusBadge = (ok: boolean | undefined, okText: string, badText: string) =>
    health === null ? <Badge tone="pending">Checking…</Badge>
      : ok ? <Badge tone="verified">{okText}</Badge>
        : <Badge tone="rejected">{badText}</Badge>;

  const cardTitle = (icon: React.ReactNode, title: string) => (
    <Box component="h2" sx={{ fontSize: 15, fontWeight: 800, mb: 2, display: 'flex', alignItems: 'center', gap: 1, '& svg': { color: 'var(--green-700)' } }}>
      {icon} {title}
    </Box>
  );

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account and system preferences" />

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: 2.5, alignItems: 'start' }}>
        {/* Account */}
        <Paper variant="glass" component="form" sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }} onSubmit={(e: React.FormEvent) => { e.preventDefault(); saveProfile(); }}>
          {cardTitle(<UserIcon size={17} />, 'Account')}
          <ErrorBox>{profileError}</ErrorBox>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, mb: 1.75 }}>
            <Box sx={{ position: 'relative' }}>
              <UserAvatar size={56} src={user?.imgUrl ? imageUrl(user.imgUrl, 'c_fill,g_face,w_200,h_200') : undefined} alt="Profile photo" sx={{ fontSize: 18 }}>
                {(user?.firstName?.[0] || 'A') + (user?.lastName?.[0] || '')}
              </UserAvatar>
              <IconButton size="small" onClick={() => photoInput.current?.click()} disabled={photoBusy} aria-label="Change photo"
                sx={{ position: 'absolute', right: -6, bottom: -6, width: 30, height: 30, background: 'var(--acc)', color: 'var(--on)', '&:hover': { background: 'var(--acc)' } }}>
                {photoBusy ? <CircularProgress size={12} thickness={5} sx={{ color: 'var(--on)' }} /> : <CameraIcon size={13} />}
              </IconButton>
            </Box>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPhotoChosen} />
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ fontSize: 12.5, color: 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</Box>
              {user?.imgUrl && (
                <Button variant="text" color="error" size="small" onClick={removePhoto} disabled={photoBusy} sx={{ ml: -0.75 }}>Remove photo</Button>
              )}
            </Box>
          </Box>
          <Stack sx={{ gap: 1.25 }}>
            <div className="field-pair" style={{ gap: 10 }}>
              <Field label="First name" required icon={<UserIcon />} autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} />
              <Field label="Last name" required autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} />
            </div>
            <Field label="Mobile number" icon={<PhoneIcon />} type="tel" autoComplete="tel" placeholder="+94 7X XXX XXXX" value={phone} onChange={e => setPhone(e.target.value)} />
            <Field label="Date of birth" icon={<CalendarIcon />} type="date" htmlInput={{ max: new Date().toISOString().slice(0, 10) }} value={dob} onChange={e => setDob(e.target.value)} />
            <Field label="Bio" multiline minRows={3} htmlInput={{ maxLength: 300 }} placeholder="A few words about you" value={bio} onChange={e => setBio(e.target.value)} />
          </Stack>
          <Button variant="contained" type="submit" fullWidth sx={{ mt: 1.5 }} loading={savingProfile} disabled={photoBusy}>Save Profile</Button>
        </Paper>

        {/* Appearance */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }}>
          {cardTitle(<MoonIcon size={17} />, 'Appearance')}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, py: 1.5 }}>
            <Box component="label" htmlFor="settings-dark" sx={{ cursor: 'pointer' }}>
              <Box sx={{ fontSize: 14, fontWeight: 700 }}>Dark Mode</Box>
              <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mt: 0.25 }}>Saved on this device</Box>
            </Box>
            <Switch id="settings-dark" checked={darkMode} onChange={toggle} />
          </Box>
        </Paper>

        {/* Security */}
        <Paper variant="glass" component="form" sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }} onSubmit={(e: React.FormEvent) => { e.preventDefault(); savePassword(); }}>
          {cardTitle(<ShieldIcon size={17} />, 'Change Password')}
          <ErrorBox>{pwError}</ErrorBox>
          <Stack sx={{ gap: 1.25 }}>
            <PasswordField label="Current password" icon={<LockIcon />} autoComplete="current-password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} />
            <PasswordField label="New password" helperText="At least 8 characters" icon={<LockIcon />} autoComplete="new-password" value={newPw} onChange={e => setNewPw(e.target.value)} />
            <PasswordField label="Confirm new password" icon={<LockIcon />} autoComplete="new-password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
            <Button variant="contained" type="submit" fullWidth loading={savingPw} disabled={!currentPw || !newPw}>Update Password</Button>
          </Stack>
        </Paper>

        {/* System */}
        <Paper variant="glass" sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }}>
          {cardTitle(<SettingsIcon size={17} />, 'System')}
          <Box sx={{ fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 2, '& > div': { display: 'flex', alignItems: 'center', gap: 1 } }}>
            <div>App Version: <strong style={{ color: 'var(--ink)' }}>1.0.0</strong></div>
            <div>API Status: {statusBadge(health?.api, 'Connected', 'Unreachable')}</div>
            <div>Database: {statusBadge(health?.db, 'Healthy', 'Down')}</div>
          </Box>
        </Paper>
      </Box>
    </div>
  );
}
