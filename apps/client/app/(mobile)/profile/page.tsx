'use client';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { applicationsApi, authApi, imageUrl } from '@/lib/api';
import { formatDate, money } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { errorMessage, useToast } from '@/lib/toast';
import { MAX_UPLOAD_BYTES, shrinkImage } from '@/lib/image';
import type { ApplicationStats } from '@/lib/types';
import type { SessionUser } from '@/lib/types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import { ErrorBox, Field, IconTile, InfoRow, MobileHeader, PasswordField, UserAvatar } from '@/components/ui';
import {
  LockIcon, HelpIcon, InfoIcon, LogoutIcon, MoonIcon, EditIcon, UserIcon,
  PhoneIcon, CalendarIcon, CameraIcon, ChevronRightIcon,
} from '@/components/icons';


/** Keeps the stored session in step with what /auth/me returns. */
const profileFields = (me: SessionUser): Partial<SessionUser> => ({
  firstName: me.firstName, lastName: me.lastName, phone: me.phone, dob: me.dob, bio: me.bio, imgUrl: me.imgUrl,
});

type Panel = 'password' | 'help' | 'about' | null;

export default function ProfilePage() {
  const { user, token, logout, updateUser } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { theme, toggle } = useTheme();
  const [stats, setStats] = useState<ApplicationStats | null>(null);
  const [panel, setPanel] = useState<Panel>(null);

  // Edit profile
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  // Change password
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    if (!token) return;
    applicationsApi.getStats(token).then(setStats).catch(() => {});
    authApi.me(token).then((me) => updateUser(profileFields(me))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleLogout = () => { logout(); router.push('/'); };
  const initials = (user?.firstName?.[0] || 'O') + (user?.lastName?.[0] || '');

  const startEdit = () => {
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setPhone(user?.phone || '');
    setDob(user?.dob?.slice(0, 10) || '');
    setBio(user?.bio || '');
    setProfileError('');
    setEditing(true);
  };

  const saveProfile = async () => {
    if (!token) return;
    setProfileError('');
    if (!firstName.trim() || !lastName.trim()) { setProfileError('First and last name are required'); return; }
    if (phone.trim() && !/^\+?[0-9 ]{7,20}$/.test(phone.trim())) { setProfileError('Enter a valid phone number'); return; }
    if (dob && dob > new Date().toISOString().slice(0, 10)) { setProfileError('Date of birth cannot be in the future'); return; }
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
      setEditing(false);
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
      setPanel(null);
      toast('Password changed');
    } catch (err) {
      setPwError(errorMessage(err, 'Could not change password'));
    } finally {
      setSavingPw(false);
    }
  };

  const menu = [
    { key: 'password' as Panel, icon: LockIcon, label: 'Change Password', color: 'var(--green-700)', bg: 'rgba(47,210,122,.14)' },
    { key: 'help' as Panel, icon: HelpIcon, label: 'Help Center', color: 'var(--orange-600)', bg: 'var(--orange-tint)' },
    { key: 'about' as Panel, icon: InfoIcon, label: 'About', color: 'var(--ink-soft)', bg: 'rgba(255,255,255,.08)' },
  ];

  const rowSx = { gap: 1.625, px: '15px', py: '13px', borderBottom: '1px solid var(--line)', '&:last-child': { borderBottom: 0 } };

  return (
    <>
      <MobileHeader title="Profile">
        {!editing && <IconButton onClick={startEdit} aria-label="Edit profile"><EditIcon size={16} /></IconButton>}
      </MobileHeader>

      {/* Avatar & Name */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: '20px 20px 8px' }}>
        <Box sx={{ position: 'relative' }}>
          <UserAvatar size={80} src={user?.imgUrl ? imageUrl(user.imgUrl, 'c_fill,g_face,w_200,h_200') : undefined} alt="Profile photo" sx={{ fontSize: 26 }}>
            {initials}
          </UserAvatar>
          {editing && (
            <IconButton onClick={() => photoInput.current?.click()} disabled={photoBusy} aria-label="Change photo"
              sx={{ position: 'absolute', right: -4, bottom: -4, width: 34, height: 34, background: 'var(--acc)', color: 'var(--on)', '&:hover': { background: 'var(--acc)' } }}>
              {photoBusy ? <CircularProgress size={14} thickness={5} sx={{ color: 'var(--on)' }} /> : <CameraIcon size={15} />}
            </IconButton>
          )}
        </Box>
        <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPhotoChosen} />
        {editing && user?.imgUrl && (
          <Button variant="text" color="error" onClick={removePhoto} disabled={photoBusy} sx={{ mt: 1.25 }}>
            Remove photo
          </Button>
        )}
        {!editing && (
          <>
            <Box sx={{ fontSize: 18, fontWeight: 800, mt: 1.5, textAlign: 'center', overflowWrap: 'anywhere' }}>{user?.firstName} {user?.lastName}</Box>
            <Box sx={{ fontSize: 12, color: 'var(--green-700)', fontWeight: 700, mt: 0.25 }}>Marketing Officer</Box>
            <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', mt: 0.5, overflowWrap: 'anywhere' }}>{user?.email}</Box>
            <Button variant="outlined" size="small" sx={{ mt: 1.75, px: 2.25 }} onClick={startEdit} startIcon={<EditIcon size={15} />}>
              Edit Profile
            </Button>
          </>
        )}
      </Box>

      {editing ? (
        /* Edit Profile form */
        <Stack component="form" noValidate sx={{ p: '8px 20px 0', gap: 1.625 }} onSubmit={(e: React.FormEvent) => { e.preventDefault(); saveProfile(); }}>
          <ErrorBox>{profileError}</ErrorBox>
          <div className="field-pair" style={{ gap: 10 }}>
            <Field id="pf-first" label="First Name" required icon={<UserIcon />} placeholder="First name" autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} />
            <Field id="pf-last" label="Last Name" required placeholder="Last name" autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} />
          </div>
          <Field id="pf-phone" label="Mobile Number" icon={<PhoneIcon />} type="tel" autoComplete="tel" placeholder="+94 7X XXX XXXX" value={phone} onChange={e => setPhone(e.target.value)} />
          <Field id="pf-dob" label="Date of Birth" icon={<CalendarIcon />} type="date" htmlInput={{ max: new Date().toISOString().slice(0, 10) }} value={dob} onChange={e => setDob(e.target.value)} />
          <Field id="pf-bio" label="Bio" multiline minRows={3} htmlInput={{ maxLength: 300 }} placeholder="A few words about you" value={bio} onChange={e => setBio(e.target.value)} helperText={`${bio.length}/300`} />
          <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', overflowWrap: 'anywhere' }}>Email: {user?.email} · contact Head Office to change it</Box>
          <Box sx={{ display: 'flex', gap: 1.25 }}>
            <Button variant="outlined" sx={{ flex: 0.5 }} onClick={() => setEditing(false)} disabled={savingProfile}>Cancel</Button>
            <Button variant="contained" type="submit" sx={{ flex: 1 }} loading={savingProfile} disabled={photoBusy}>Save Changes</Button>
          </Box>
        </Stack>
      ) : (user?.phone || user?.dob || user?.bio) && (
        /* Personal details */
        <Box sx={{ px: 2.5, mt: 1.5 }}>
          <Paper variant="glass" sx={{ p: '2px 15px', boxShadow: 'none', '& > div:last-of-type': { borderBottom: 0 } }}>
            {user?.phone && <InfoRow label="Mobile" value={user.phone} />}
            {user?.dob && <InfoRow label="Date of Birth" value={formatDate(user.dob)} />}
            {user?.bio && <InfoRow label="Bio" value={user.bio} />}
          </Paper>
        </Box>
      )}

      {/* Stats */}
      <Box sx={{ px: 2.5, mt: 2 }}>
        <Paper variant="glassMd" className="pf-stats">
          {[
            { val: stats?.total ?? '–', label: 'Clients' },
            { val: stats?.verified ?? '–', label: 'Verified' },
            { val: stats?.pending ?? '–', label: 'Pending' },
            { val: stats?.rejected ?? '–', label: 'Postponed' },
          ].map((s) => (
            <div key={s.label}>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--green-700)' }}>{s.val}</div>
              <div style={{ fontSize: 10.5, color: 'var(--ink-soft)', fontWeight: 700, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </Paper>
        {stats && (
          <Box sx={{ fontSize: 12, color: 'var(--ink-soft)', textAlign: 'center', mt: 1.25 }}>
            Verified investments: <strong style={{ color: 'var(--ink)' }}>{money(stats.totalInvestment)}</strong>
          </Box>
        )}
      </Box>

      {/* Menu */}
      <Box sx={{ p: '16px 20px 0' }}>
        <Paper variant="glass" sx={{ overflow: 'hidden', boxShadow: 'none' }}>
          <List disablePadding>
            <ListItem sx={rowSx} secondaryAction={null}>
              <IconTile size={32} bg="rgba(110,160,255,.16)" color="#8DB8FF"><MoonIcon size={16} /></IconTile>
              <Box component="label" htmlFor="pf-dark" sx={{ flex: 1, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Dark Mode</Box>
              <Switch id="pf-dark" checked={theme === 'dark'} onChange={toggle} />
            </ListItem>
            {menu.map((item) => (
              <Box key={item.label} component="li" sx={{ listStyle: 'none', borderBottom: '1px solid var(--line)', '&:last-child': { borderBottom: 0 } }}>
                <ListItemButton
                  sx={{ ...rowSx, borderBottom: 0 }}
                  aria-expanded={panel === item.key}
                  onClick={() => setPanel(panel === item.key ? null : item.key)}
                >
                  <IconTile size={32} bg={item.bg} color={item.color}><item.icon size={16} /></IconTile>
                  <Box component="span" sx={{ flex: 1, fontSize: 14, fontWeight: 700 }}>{item.label}</Box>
                  <Box component="span" sx={{ display: 'flex', color: 'var(--ink-faint)', transform: panel === item.key ? 'rotate(90deg)' : undefined, transition: 'transform .2s ease' }}>
                    <ChevronRightIcon size={15} />
                  </Box>
                </ListItemButton>
                <Collapse in={panel === item.key} unmountOnExit>
                  {item.key === 'password' && (
                    <Stack component="form" sx={{ p: '4px 15px 14px', gap: 1.25 }} onSubmit={(e: React.FormEvent) => { e.preventDefault(); savePassword(); }}>
                      <ErrorBox>{pwError}</ErrorBox>
                      <PasswordField icon={<LockIcon />} autoComplete="current-password" placeholder="Current password" htmlInput={{ 'aria-label': 'Current password' }} value={currentPw} onChange={e => setCurrentPw(e.target.value)} />
                      <PasswordField icon={<LockIcon />} autoComplete="new-password" placeholder="New password (min 8 characters)" htmlInput={{ 'aria-label': 'New password' }} value={newPw} onChange={e => setNewPw(e.target.value)} />
                      <PasswordField icon={<LockIcon />} autoComplete="new-password" placeholder="Confirm new password" htmlInput={{ 'aria-label': 'Confirm new password' }} value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
                      <Button variant="contained" type="submit" fullWidth loading={savingPw} disabled={!currentPw || !newPw}>Update Password</Button>
                    </Stack>
                  )}
                  {item.key === 'help' && (
                    <Box sx={{ p: '4px 15px 14px', fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                      Tap <strong>+</strong> to onboard a client. Drafts are saved after every step, so you can continue later from the client&apos;s profile. For account or password problems contact your Head Office administrator.
                    </Box>
                  )}
                  {item.key === 'about' && (
                    <Box sx={{ p: '4px 15px 14px', fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                      PGG Marketing Field App · Version 1.0.0<br />Prestige Glamour Group — Client Onboarding &amp; Investor Communication
                    </Box>
                  )}
                </Collapse>
              </Box>
            ))}
          </List>
        </Paper>
      </Box>

      {/* Logout */}
      <Box sx={{ p: 2.5 }}>
        <Button variant="outlined" color="error" fullWidth onClick={handleLogout} startIcon={<LogoutIcon size={17} />}>
          Log Out
        </Button>
      </Box>
    </>
  );
}
