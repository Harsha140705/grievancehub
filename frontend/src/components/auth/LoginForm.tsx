import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, Loader2, AlertCircle } from 'lucide-react';
import { authApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { AuthUser } from '../../context/AuthContext';

// ─── Schema ──────────────────────────────────────────────────
const loginSchema = z.object({
  email:    z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginFormData = z.infer<typeof loginSchema>;

// ─── Component ───────────────────────────────────────────────
export default function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const { login } = useAuth();
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginFormData) => {
    setServerError('');
    setIsLoading(true);
    try {
      const res = await authApi.login(data);
      login(res.data.token, res.data.user as AuthUser);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? 'Invalid credentials. Please try again.';
      setServerError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      key="login"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Header */}
      <div className="text-center mb-8">
        <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.875rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
          Welcome back
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
          Sign in to your GrievanceHub account
        </p>
      </div>

      {/* Server Error */}
      {serverError && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="shake"
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'var(--color-danger-light)', border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '0.625rem', padding: '0.75rem 1rem',
            color: '#b91c1c', fontSize: '0.875rem', marginBottom: '1.25rem',
            fontWeight: 500,
          }}
        >
          <AlertCircle size={16} />
          {serverError}
        </motion.div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
        {/* Email */}
        <div>
          <label className="form-label" htmlFor="login-email">Email address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={16} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', pointerEvents: 'none' }} />
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              className={`input-base ${errors.email ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }}
              {...register('email')}
            />
          </div>
          {errors.email && <p className="error-text">{errors.email.message}</p>}
        </div>

        {/* Password */}
        <div>
          <label className="form-label" htmlFor="login-password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={16} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', pointerEvents: 'none' }} />
            <input
              id="login-password"
              type="password"
              placeholder="••••••••"
              className={`input-base ${errors.password ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }}
              {...register('password')}
            />
          </div>
          {errors.password && <p className="error-text">{errors.password.message}</p>}
        </div>

        {/* Submit */}
        <button type="submit" className="btn-primary" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
          {isLoading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
          {isLoading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      {/* Switch */}
      <p style={{ textAlign: 'center', marginTop: '1.75rem', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
        Don't have an account?{' '}
        <button
          onClick={onSwitch}
          style={{ color: 'var(--color-primary)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          Create one
        </button>
      </p>
    </motion.div>
  );
}
