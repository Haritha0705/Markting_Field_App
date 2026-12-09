'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ADMIN_ROLES } from '@/lib/auth-context';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import { ErrorBox, Field, InfoStrip, PasswordField } from '@/components/ui';
import { authApi } from '@/lib/api';
import { UserIcon, LockIcon, ShieldIcon } from '@/components/icons';
import { BrandLogo } from '@/components/brand-logo';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { login, user, ready } = useAuth();
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (ready && user?.role === 'agent') router.replace('/dashboard');
  }, [ready, user, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    // Our own checks replace the browser's popups, so only one message shows at a time
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Enter a valid email address'); return; }
    if (!password) { setError('Enter your password'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(email.trim(), password);
      if (ADMIN_ROLES.includes(res.user.role)) {
        setError('Admin accounts sign in at the admin portal');
        return;
      }
      if (res.user.role !== 'agent') {
        setError('This app is for marketing officers only');
        return;
      }
      login(res.accessToken, res.user);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mobile-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Hero */}
      <div style={{
        position: 'relative',
        height: 260,
        flexShrink: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color: '#fff',
        padding: '0 30px',
        background: 'radial-gradient(90% 320px at 50% -60px, rgba(47,210,122,.45), transparent 70%), linear-gradient(180deg, #0A2718 0, #050B08 360px)',
      }}>
        <div style={{ marginBottom: 12 }}>
          <BrandLogo size={62} radius={18} glow />
        </div>
        <div style={{ fontSize: 23, fontWeight: 800, letterSpacing: .5 }}>PGG</div>
        <div style={{ fontSize: 10.5, letterSpacing: 2.5, color: 'rgba(255,255,255,.75)', marginTop: 2, fontWeight: 600 }}>PRESTIGE GLAMOUR GROUP</div>
        <div style={{ fontSize: 19, fontWeight: 800, marginTop: 20 }}>Marketing Field App</div>
        <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>Client Onboarding &amp; Investor Communication</div>
      </div>

      {/* Login Form */}
      <Box component="form" onSubmit={handleLogin} noValidate sx={{ flex: 1, p: '26px 24px', display: 'flex', flexDirection: 'column' }}>
        <Box component="h1" sx={{ fontSize: 14, fontWeight: 800, color: 'var(--ink-soft)', mb: 1.75 }}>Officer Login</Box>

        <ErrorBox>{error}</ErrorBox>

        <Field
          icon={<UserIcon />}
          type="email"
          placeholder="Email Address"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          htmlInput={{ 'aria-label': 'Email Address' }}
          sx={{ mb: 1.625 }}
        />
        <PasswordField
          icon={<LockIcon />}
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          htmlInput={{ 'aria-label': 'Password' }}
          sx={{ mb: 1 }}
        />

        <Button variant="text" onClick={() => setShowHelp((v) => !v)} aria-expanded={showHelp} sx={{ alignSelf: 'flex-end', mb: showHelp ? 1 : 2 }}>
          Forgot Password?
        </Button>
        <Collapse in={showHelp}>
          <InfoStrip sx={{ mb: 2.5 }}>
            <span>Ask your Head Office administrator to reset your password.</span>
          </InfoStrip>
        </Collapse>

        <Button variant="contained" type="submit" fullWidth loading={loading}>
          Login
        </Button>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.875, mt: 2.25, fontSize: 12, color: 'var(--ink-soft)' }}>
          <ShieldIcon size={15} />
          Secure login · Your data is protected
        </Box>
      </Box>
    </div>
  );
}
