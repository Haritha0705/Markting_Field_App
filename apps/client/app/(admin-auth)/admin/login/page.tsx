'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ADMIN_ROLES } from '@/lib/auth-context';
import { authApi } from '@/lib/api';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import { ErrorBox, Field, PasswordField } from '@/components/ui';
import { UserIcon, LockIcon, ShieldIcon } from '@/components/icons';
import { BrandLogo } from '@/components/brand-logo';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { login, isAdmin, ready } = useAuth();

  useEffect(() => {
    if (ready && isAdmin) router.replace('/admin/dashboard');
  }, [ready, isAdmin, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(email, password);
      if (!ADMIN_ROLES.includes(res.user.role)) {
        setError("This account doesn't have admin access.");
        return;
      }
      login(res.accessToken, res.user);
      router.push('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth">
      {/* Brand panel */}
      <aside className="admin-auth-brand">
        <div style={{ marginBottom: 16 }}>
          <BrandLogo size={64} radius={18} glow />
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: .5 }}>PGG Admin</div>
        <div style={{ fontSize: 11, letterSpacing: 2.5, color: 'rgba(255,255,255,.75)', marginTop: 4, fontWeight: 600, textTransform: 'uppercase' }}>Head Office</div>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,.8)', marginTop: 24, maxWidth: 320 }}>
          Client Onboarding &amp; Investor Communication
        </div>
      </aside>

      {/* Form */}
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <Paper variant="glass" component="form" onSubmit={handleLogin} className="admin-auth-card">
          {/* Logo mark when the brand panel is hidden (tablet / phone) */}
          <Box className="admin-auth-mark" sx={{ alignItems: 'center', gap: 1.25, mb: 2.5 }}>
            <BrandLogo size={36} radius={11} />
            <div>
              <Box sx={{ fontSize: 15, fontWeight: 800 }}>PGG Admin</Box>
              <Box sx={{ fontSize: 10, color: 'var(--ink-faint)', fontWeight: 600 }}>Head Office</Box>
            </div>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Box component="h1" sx={{ fontSize: 24, fontWeight: 800 }}>Admin Login</Box>
            <Box component="p" sx={{ fontSize: 13, color: 'var(--ink-soft)', mt: 0.5 }}>Sign in to the PGG head office panel</Box>
          </Box>

          <ErrorBox>{error}</ErrorBox>

          <Field
            id="admin-email"
            label="Email Address"
            icon={<UserIcon />}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            sx={{ mb: 2 }}
          />
          <PasswordField
            id="admin-password"
            label="Password"
            icon={<LockIcon />}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            sx={{ mb: 3 }}
          />

          <Button variant="contained" type="submit" fullWidth loading={loading}>
            Login
          </Button>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mt: 2.5, fontSize: 12, color: 'var(--ink-soft)' }}>
            <ShieldIcon size={15} />
            Secure login · Your data is protected
          </Box>
        </Paper>
      </main>
    </div>
  );
}
