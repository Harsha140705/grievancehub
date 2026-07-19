import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Mail, Lock, Phone, Shield, ChevronDown,
  Loader2, AlertCircle, CheckCircle2, XCircle, UserPlus,
} from 'lucide-react';
import { authApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { AuthUser } from '../../context/AuthContext';

// ─── Schema ──────────────────────────────────────────────────
const passwordSchema = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[A-Z]/, 'One uppercase letter required')
  .regex(/[0-9]/, 'One number required')
  .regex(/[^A-Za-z0-9]/, 'One special character required');

const signupSchema = z.object({
  name:     z.string().min(2, 'Name must be at least 2 characters'),
  email:    z.string().email('Enter a valid email address'),
  password: passwordSchema,
  phone:    z.string().regex(/^\+?[0-9]{7,15}$/, 'Enter a valid phone number'),
  role:     z.enum(['citizen', 'officer', 'admin'] as const, { error: 'Select a role' }),
  sector:   z.enum(['food', 'education', 'roads', 'electricity'] as const).optional(),
}).superRefine((data, ctx) => {
  if (data.role === 'officer' && !data.sector) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['sector'], message: 'Sector is required for officers' });
  }
});

type SignupFormData = z.infer<typeof signupSchema>;

// ─── Password Requirement ─────────────────────────────────────
type Req = { label: string; test: (v: string) => boolean };
const PASSWORD_REQS: Req[] = [
  { label: 'At least 8 characters',  test: (v) => v.length >= 8 },
  { label: 'One uppercase letter',    test: (v) => /[A-Z]/.test(v) },
  { label: 'One number',              test: (v) => /[0-9]/.test(v) },
  { label: 'One special character',   test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const SECTORS = [
  { value: 'food',        label: '🍎 Food & Safety' },
  { value: 'education',   label: '📚 Education' },
  { value: 'roads',       label: '🛣️ Roads & Infrastructure' },
  { value: 'electricity', label: '⚡ Electricity' },
] as const;

const ROLES = [
  { value: 'citizen', label: '👤 Citizen', desc: 'Submit & track complaints' },
  { value: 'officer', label: '🛡️ Officer', desc: 'Resolve sector complaints' },
  { value: 'admin',   label: '⚙️ Admin',   desc: 'Full system access' },
] as const;

// ─── Component ───────────────────────────────────────────────
export default function SignupForm({ onSwitch }: { onSwitch: () => void }) {
  const { login } = useAuth();
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading]     = useState(false);
  const [pwValue, setPwValue]         = useState('');

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors },
  } = useForm<SignupFormData>({ resolver: zodResolver(signupSchema) });

  const selectedRole = watch('role');
  const passwordWatch = watch('password', '');

  useEffect(() => { setPwValue(passwordWatch ?? ''); }, [passwordWatch]);

  const onSubmit = async (data: SignupFormData) => {
    setServerError('');
    setIsLoading(true);
    try {
      const res = await authApi.register(data);
      login(res.data.token, res.data.user as AuthUser);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? 'Registration failed. Please try again.';
      setServerError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Styles ──────────────────────────────────────────────────
  const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.375rem' };
  const iconWrap: React.CSSProperties = { position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', pointerEvents: 'none' };

  return (
    <motion.div
      key="signup"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Header */}
      <div className="text-center" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.875rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.375rem' }}>
          Create account
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
          Join GrievanceHub and make your voice heard
        </p>
      </div>

      {/* Server Error */}
      <AnimatePresence>
        {serverError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="shake"
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              background: 'var(--color-danger-light)', border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '0.625rem', padding: '0.75rem 1rem',
              color: '#b91c1c', fontSize: '0.875rem', marginBottom: '1rem',
              fontWeight: 500,
            }}
          >
            <AlertCircle size={16} />
            {serverError}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* Name */}
        <div style={fieldStyle}>
          <label className="form-label" htmlFor="su-name">Full Name</label>
          <div style={{ position: 'relative' }}>
            <User size={16} style={iconWrap} />
            <input id="su-name" type="text" placeholder="John Doe"
              className={`input-base ${errors.name ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }} {...register('name')} />
          </div>
          {errors.name && <p className="error-text">{errors.name.message}</p>}
        </div>

        {/* Email */}
        <div style={fieldStyle}>
          <label className="form-label" htmlFor="su-email">Email address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={16} style={iconWrap} />
            <input id="su-email" type="email" placeholder="you@example.com"
              className={`input-base ${errors.email ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }} {...register('email')} />
          </div>
          {errors.email && <p className="error-text">{errors.email.message}</p>}
        </div>

        {/* Password */}
        <div style={fieldStyle}>
          <label className="form-label" htmlFor="su-password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={16} style={iconWrap} />
            <input id="su-password" type="password" placeholder="Create a strong password"
              className={`input-base ${errors.password ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }} {...register('password')} />
          </div>
          {errors.password && <p className="error-text">{errors.password.message}</p>}

          {/* Password Strength Indicators */}
          <AnimatePresence>
            {pwValue.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr',
                  gap: '0.25rem 0.75rem', marginTop: '0.5rem',
                  padding: '0.625rem 0.75rem',
                  background: '#f8fafc',
                  borderRadius: '0.5rem', border: '1px solid var(--color-border)',
                }}
              >
                {PASSWORD_REQS.map((req) => {
                  const ok = req.test(pwValue);
                  return (
                    <div key={req.label} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      {ok
                        ? <CheckCircle2 size={13} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                        : <XCircle     size={13} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
                      }
                      <span style={{ fontSize: '0.75rem', color: ok ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                        {req.label}
                      </span>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Phone */}
        <div style={fieldStyle}>
          <label className="form-label" htmlFor="su-phone">Phone number</label>
          <div style={{ position: 'relative' }}>
            <Phone size={16} style={iconWrap} />
            <input id="su-phone" type="tel" placeholder="+91 98765 43210"
              className={`input-base ${errors.phone ? 'error shake' : ''}`}
              style={{ paddingLeft: '2.5rem' }} {...register('phone')} />
          </div>
          {errors.phone && <p className="error-text">{errors.phone.message}</p>}
        </div>

        {/* Role */}
        <div style={fieldStyle}>
          <label className="form-label">Role</label>
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {ROLES.map((r) => {
                  const selected = field.value === r.value;
                  return (
                    <label
                      key={r.value}
                      htmlFor={`role-${r.value}`}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem',
                        padding: '0.625rem 0.875rem',
                        borderRadius: '0.625rem', cursor: 'pointer',
                        border: `1px solid ${selected ? 'rgba(37,99,235,0.4)' : 'var(--color-border)'}`,
                        background: selected ? 'rgba(37,99,235,0.05)' : 'rgba(255,255,255,0.5)',
                        transition: 'all 0.15s',
                      }}
                    >
                      <input
                        type="radio"
                        id={`role-${r.value}`}
                        value={r.value}
                        checked={selected}
                        onChange={() => field.onChange(r.value)}
                        style={{ accentColor: 'var(--color-primary)' }}
                      />
                      <Shield size={15} style={{ color: selected ? 'var(--color-primary)' : 'var(--color-text-muted)' }} />
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: selected ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>
                          {r.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{r.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          />
          {errors.role && <p className="error-text">{errors.role.message}</p>}
        </div>

        {/* Sector — conditional on officer role */}
        <AnimatePresence>
          {selectedRole === 'officer' && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 0 }}
              exit={{ opacity: 0, height: 0 }}
              style={{ overflow: 'hidden', ...fieldStyle }}
            >
              <label className="form-label" htmlFor="su-sector">
                Assigned Sector
              </label>
              <div style={{ position: 'relative' }}>
                <ChevronDown size={16} style={{ ...iconWrap, left: 'auto', right: '0.875rem', transform: 'translateY(-50%)' }} />
                <select
                  id="su-sector"
                  className={`input-base ${errors.sector ? 'error shake' : ''}`}
                  style={{ paddingRight: '2.5rem', appearance: 'none', cursor: 'pointer' }}
                  {...register('sector')}
                  defaultValue=""
                >
                  <option value="" disabled>Select your sector…</option>
                  {SECTORS.map((s) => (
                    <option key={s.value} value={s.value}
                      style={{ background: '#ffffff', color: 'var(--color-text-primary)' }}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              {errors.sector && <p className="error-text">{errors.sector.message}</p>}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit */}
        <button type="submit" className="btn-primary" disabled={isLoading} style={{ marginTop: '0.5rem' }}>
          {isLoading ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}
          {isLoading ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      {/* Switch */}
      <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
        Already have an account?{' '}
        <button
          onClick={onSwitch}
          style={{ color: 'var(--color-primary)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          Sign in
        </button>
      </p>
    </motion.div>
  );
}
