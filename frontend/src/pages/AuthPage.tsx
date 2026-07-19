import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LoginForm  from '../components/auth/LoginForm';
import SignupForm from '../components/auth/SignupForm';

// ─── Decorative blob component ───────────────────────────────
function Blob({ style }: { style: React.CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        borderRadius: '50%',
        filter: 'blur(80px)',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        background: 'var(--color-bg)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* ── Animated Background Blobs ── */}
      <Blob
        style={{
          width: 600, height: 600,
          top: '-15%', left: '-10%',
          background: 'radial-gradient(circle, rgba(37,99,235,0.06) 0%, transparent 70%)',
          animation: 'blobFloat 9s ease-in-out infinite',
        }}
      />
      <Blob
        style={{
          width: 500, height: 500,
          bottom: '-10%', right: '-5%',
          background: 'radial-gradient(circle, rgba(14,165,233,0.04) 0%, transparent 70%)',
          animation: 'blobFloat 11s ease-in-out 2s infinite',
        }}
      />
      <Blob
        style={{
          width: 350, height: 350,
          top: '50%', right: '15%',
          background: 'radial-gradient(circle, rgba(37,99,235,0.03) 0%, transparent 70%)',
          animation: 'blobFloat 7s ease-in-out 5s infinite',
        }}
      />

      {/* ── Grid overlay ── */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', inset: 0,
          backgroundImage: `
            linear-gradient(rgba(37,99,235,0.012) 1px, transparent 1px),
            linear-gradient(90deg, rgba(37,99,235,0.012) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          pointerEvents: 'none',
        }}
      />

      {/* ── Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: mode === 'signup' ? '460px' : '420px',
          transition: 'max-width 0.3s ease',
        }}
      >
        {/* Logo / Brand */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56, height: 56,
              borderRadius: '1rem',
              background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
              marginBottom: '1rem',
              boxShadow: '0 8px 24px rgba(37,99,235,0.2)',
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h1
            style={{
              fontFamily: 'Outfit, sans-serif',
              fontSize: '1.5rem',
              fontWeight: 800,
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            GrievanceHub
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem', fontWeight: 500 }}>
            Citizen complaint management platform
          </p>
        </div>

        {/* Glass panel */}
        <div
          className="glass-card glow-ring"
          style={{ padding: '2.25rem 2rem' }}
        >
          {/* Mode tabs */}
          <div
            style={{
              display: 'flex',
              background: '#f1f5f9',
              borderRadius: '0.625rem',
              padding: '0.25rem',
              marginBottom: '2rem',
            }}
          >
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                id={`auth-tab-${m}`}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  borderRadius: '0.4rem',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'Outfit, sans-serif',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  transition: 'all 0.2s',
                  background: mode === m ? 'linear-gradient(135deg, #2563eb, #3b82f6)' : 'transparent',
                  color: mode === m ? 'white' : 'var(--color-text-secondary)',
                  boxShadow: mode === m ? '0 2px 10px rgba(37,99,235,0.2)' : 'none',
                }}
              >
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          {/* Animated form swap */}
          <AnimatePresence mode="wait">
            {mode === 'login'
              ? <LoginForm  key="login"  onSwitch={() => setMode('signup')} />
              : <SignupForm key="signup" onSwitch={() => setMode('login')}  />
            }
          </AnimatePresence>
        </div>

        {/* Footer text */}
        <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
          By continuing, you agree to our{' '}
          <span style={{ color: 'var(--color-text-secondary)', textDecoration: 'underline', cursor: 'pointer' }}>Terms of Service</span>
          {' '}and{' '}
          <span style={{ color: 'var(--color-text-secondary)', textDecoration: 'underline', cursor: 'pointer' }}>Privacy Policy</span>
        </p>
      </motion.div>
    </div>
  );
}
