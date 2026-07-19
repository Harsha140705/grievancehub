import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, ClipboardList, LogOut, Bell, PlusCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CitizenHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/auth'); };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', padding: '1.5rem' }}>
      {/* Nav */}
      <nav
        className="glass-card"
        style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.875rem 1.5rem', marginBottom: '2rem',
        }}
      >
        <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1.25rem', background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.02em' }}>
          GrievanceHub
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <Link to="/complaints" style={{ color: 'var(--color-text-secondary)', textDecoration: 'none', fontSize: '0.9375rem', fontWeight: 600, transition: 'color 0.2s' }} className="hover:text-blue-600">My Complaints</Link>
          <button onClick={handleLogout} title="Logout" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.9375rem', fontWeight: 600 }} className="hover:text-red-600 transition-colors">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="page-enter" style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', padding: '3.5rem 1rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.15)', borderRadius: 100, padding: '0.4rem 1rem', marginBottom: '1.5rem' }}>
          <Bell size={14} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-primary)', fontWeight: 600 }}>Welcome back, {user?.name?.split(' ')[0]}!</span>
        </div>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(2.25rem, 5vw, 3.25rem)', fontWeight: 800, marginBottom: '1.25rem', lineHeight: 1.15, color: 'var(--color-text-primary)' }}>
          Your voice <span style={{ background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>matters</span>
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.0625rem', maxWidth: 520, margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
          Submit a complaint, track its progress, and see real change in your community.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/complaint">
            <button className="btn-primary" style={{ width: 'auto', padding: '0.75rem 1.75rem', fontSize: '0.9375rem' }}>
              <PlusCircle size={18} /> File a Complaint
            </button>
          </Link>
          <Link to="/complaints">
            <button className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.75rem', fontSize: '0.9375rem' }}>
              <ClipboardList size={18} /> View Board
            </button>
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', maxWidth: 800, margin: '0 auto' }}>
        {[
          { icon: FileText,     label: 'Complaints Filed', value: '—', color: '#2563eb' },
          { icon: ClipboardList, label: 'Under Review',    value: '—', color: '#0ea5e9' },
          { icon: Bell,         label: 'Resolved',         value: '—', color: '#10b981' },
        ].map(({ icon: Icon, label, value, color }) => (
          <motion.div
            key={label}
            className="glass-card"
            whileHover={{ y: -4, boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)' }}
            transition={{ duration: 0.2 }}
            style={{ padding: '2rem 1.5rem', textAlign: 'center', cursor: 'default' }}
          >
            <div style={{ display: 'inline-flex', padding: '0.75rem', borderRadius: '50%', background: `${color}12`, marginBottom: '1rem' }}>
              <Icon size={24} style={{ color }} />
            </div>
            <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '2rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>{value}</div>
            <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', fontWeight: 550, marginTop: '0.25rem' }}>{label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
