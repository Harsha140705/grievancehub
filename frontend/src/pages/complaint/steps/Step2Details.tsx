import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, AlignLeft, Zap, MapPin, AlertTriangle } from 'lucide-react';
import type { WizardData, UrgencyLevel } from '../types';
import { validateContent } from '../api';

const URGENCY_OPTIONS: {
  value: UrgencyLevel;
  label: string;
  desc: string;
  color: string;
  glow: string;
}[] = [
  { value: 'low',       label: 'Low',       desc: 'Minor inconvenience',   color: '#22c55e', glow: '#22c55e30' },
  { value: 'medium',    label: 'Medium',    desc: 'Noticeable impact',     color: '#f59e0b', glow: '#f59e0b30' },
  { value: 'high',      label: 'High',      desc: 'Significant disruption',color: '#ef4444', glow: '#ef444430' },
  { value: 'emergency', label: '🚨 Emergency', desc: 'Immediate hazard',   color: '#dc2626', glow: '#dc262640' },
];

const AREA_SIZES = ['Individual', 'Street / Block', 'Ward / Zone', 'City-wide', 'District-wide'];

interface ValidationAlert {
  spamIndex: number;
  abusive: boolean;
  flaggedWords: string[];
}

interface Props {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function Step2Details({ data, onChange }: Props) {
  const [validating, setValidating] = useState(false);
  const [alert, setAlert] = useState<ValidationAlert | null>(null);
  const prevContentRef = useRef('');

  const debouncedTitle = useDebounce(data.title, 700);
  const debouncedDesc  = useDebounce(data.description, 700);

  useEffect(() => {
    const content = debouncedTitle + debouncedDesc;
    if (content.length < 10 || content === prevContentRef.current) return;
    prevContentRef.current = content;

    let cancelled = false;
    setValidating(true);
    validateContent(debouncedTitle, debouncedDesc).then((res) => {
      if (cancelled) return;
      setValidating(false);
      if (res.spamIndex > 0.5 || res.abusive) {
        setAlert(res);
      } else {
        setAlert(null);
      }
    });
    return () => { cancelled = true; };
  }, [debouncedTitle, debouncedDesc]);

  const titleError   = data.title.length > 0 && data.title.length < 5;
  const descError    = data.description.length > 0 && data.description.length < 20;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <label className="form-label flex items-center gap-2">
          <FileText size={13} className="text-blue-600" />
          Grievance Title
          {validating && (
            <span className="ml-auto text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Checking…
            </span>
          )}
        </label>
        <input
          type="text"
          className={`input-base ${titleError ? 'error' : ''}`}
          placeholder="Brief title of your complaint (min 5 chars)"
          value={data.title}
          onChange={(e) => onChange({ title: e.target.value })}
          maxLength={120}
        />
        {titleError && <p className="error-text">Title must be at least 5 characters.</p>}
        <div className="text-right text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
          {data.title.length}/120
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="form-label flex items-center gap-2">
          <AlignLeft size={13} className="text-blue-600" />
          Detailed Description
        </label>
        <textarea
          className={`input-base ${descError ? 'error' : ''}`}
          rows={4}
          placeholder="Describe the issue in detail (min 20 chars)…"
          value={data.description}
          onChange={(e) => onChange({ description: e.target.value })}
          maxLength={1000}
          style={{ resize: 'vertical' }}
        />
        {descError && (
          <p className="error-text">Description must be at least 20 characters.</p>
        )}
        <div className="text-right text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
          {data.description.length}/1000
        </div>
      </div>

      {/* Validation alert */}
      <AnimatePresence>
        {alert && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            className="flex gap-3 p-4 rounded-xl"
            style={{
              background: 'var(--color-danger-light)',
              border: '1px solid rgba(239,68,68,0.2)',
            }}
          >
            <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">Content Validation Warning</p>
              {alert.abusive && (
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  Abusive / offensive language detected. Please revise your text.
                </p>
              )}
              {alert.spamIndex > 0.5 && (
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  High spam score ({Math.round(alert.spamIndex * 100)}%). Your submission may be flagged.
                </p>
              )}
              {alert.flaggedWords.length > 0 && (
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  Flagged terms:{' '}
                  {alert.flaggedWords.map((w) => (
                    <code key={w} className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-xs font-semibold mx-0.5">
                      {w}
                    </code>
                  ))}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Urgency */}
      <div>
        <label className="form-label flex items-center gap-2">
          <Zap size={13} className="text-blue-600" />
          Urgency Level
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {URGENCY_OPTIONS.map(({ value, label, desc, color }) => {
            const sel = data.urgency === value;
            return (
              <motion.button
                key={value}
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onChange({ urgency: value })}
                className="flex flex-col items-start p-4 rounded-xl border text-left transition-all"
                style={{
                  borderColor: sel ? color : 'var(--color-border)',
                  background: sel ? `${color}0a` : '#ffffff',
                  boxShadow: sel ? `0 6px 16px ${color}12` : 'var(--glass-shadow)',
                  cursor: 'pointer',
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                  <span className="text-sm font-bold" style={{ color: sel ? color : 'var(--color-text-primary)', fontFamily: 'Outfit, sans-serif' }}>
                    {label}
                  </span>
                </div>
                <span className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  {desc}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Area size */}
      <div>
        <label className="form-label flex items-center gap-2">
          <MapPin size={13} className="text-blue-600" />
          Affected Area Size
        </label>
        <div className="flex flex-wrap gap-2">
          {AREA_SIZES.map((s) => {
            const sel = data.affectedAreaSize === s;
            return (
              <motion.button
                key={s}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onChange({ affectedAreaSize: s })}
                className="px-4 py-2 rounded-full text-sm border transition-all"
                style={{
                  borderColor: sel ? 'var(--color-primary)' : 'var(--color-border)',
                  background: sel ? 'rgba(37,99,235,0.08)' : '#ffffff',
                  color: sel ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                  fontWeight: sel ? 600 : 500,
                  boxShadow: 'var(--glass-shadow)',
                  cursor: 'pointer',
                }}
              >
                {s}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
