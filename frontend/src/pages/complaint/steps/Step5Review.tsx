import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Tag, AlignLeft, MapPin, Image, ThumbsUp, X, AlertTriangle, ExternalLink } from 'lucide-react';
import type { WizardData } from '../types';
import type { NearbyComplaint } from '../api';

interface Props {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
  nearbyComplaints: NearbyComplaint[];
  showDuplicateModal: boolean;
  onDismissDuplicate: () => void;
  onUpvote: (id: string) => void;
  onJumpToStep?: (step: number) => void;
}

export default function Step5Review({ data, onChange, nearbyComplaints, showDuplicateModal, onDismissDuplicate, onUpvote, onJumpToStep }: Props) {
  const imagePreviews = data.uploads.filter((u) => u.previewUrl && u.status === 'done');

  return (
    <div className="space-y-5 relative">
      {/* CAPTCHA */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 p-4 rounded-xl cursor-pointer"
        style={{
          background: data.captchaChecked ? 'rgba(16,185,129,0.06)' : '#ffffff',
          border: `1px solid ${data.captchaChecked ? 'rgba(16,185,129,0.30)' : 'var(--color-border)'}`,
          boxShadow: 'var(--glass-shadow)',
          transition: 'all 0.3s',
        }}
        onClick={() => onChange({ captchaChecked: !data.captchaChecked })}
      >
        <div
          className="w-6 h-6 rounded border-2 flex items-center justify-center shrink-0 transition-all"
          style={{
            borderColor: data.captchaChecked ? '#10b981' : 'var(--color-border)',
            background: data.captchaChecked ? '#10b981' : 'transparent',
          }}
        >
          {data.captchaChecked && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-xs text-white font-bold"
            >
              ✓
            </motion.span>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            I'm not a robot
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
            Confirm you are submitting this complaint in good faith.
          </p>
        </div>
        <CheckSquare
          size={18}
          className="ml-auto"
          style={{ color: data.captchaChecked ? '#10b981' : 'var(--color-text-muted)' }}
        />
      </motion.div>

      {/* Dashboard review section list */}
      <div className="space-y-3">
        {/* Section 1: Category */}
        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Tag size={13} className="text-blue-600" /> Department & Category
            </span>
            {onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="text-xs text-blue-600 font-bold hover:underline bg-none border-none cursor-pointer"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Edit
              </button>
            )}
          </div>
          <p className="text-sm font-bold text-slate-800 capitalize">
            {data.category || 'Not selected'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{data.subCategory}</p>
        </div>

        {/* Section 2: Details */}
        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <AlignLeft size={13} className="text-blue-600" /> Grievance Content
            </span>
            {onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="text-xs text-blue-600 font-bold hover:underline bg-none border-none cursor-pointer"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Edit
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-[10px] px-2 py-0.5 rounded font-bold capitalize"
              style={{
                background: data.urgency === 'emergency' ? 'var(--color-danger-light)' : 'rgba(37,99,235,0.08)',
                color: data.urgency === 'emergency' ? 'var(--color-danger)' : 'var(--color-primary)',
              }}
            >
              {data.urgency}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Area: {data.affectedAreaSize}</span>
          </div>
          <h4 className="text-sm font-bold text-slate-800">{data.title || '—'}</h4>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{data.description || '—'}</p>
        </div>

        {/* Section 3: Evidence */}
        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Image size={13} className="text-blue-600" /> Media Evidence
            </span>
            {onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="text-xs text-blue-600 font-bold hover:underline bg-none border-none cursor-pointer"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Edit
              </button>
            )}
          </div>
          {imagePreviews.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {imagePreviews.map((up) => (
                <div
                  key={up.id}
                  className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200"
                >
                  <img src={up.previewUrl} alt={up.file.name} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic mt-1">No files uploaded (optional step)</p>
          )}
        </div>

        {/* Section 4: Location */}
        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin size={13} className="text-blue-600" /> Incident Location
            </span>
            {onJumpToStep && (
              <button
                type="button"
                onClick={() => onJumpToStep(4)}
                className="text-xs text-blue-600 font-bold hover:underline bg-none border-none cursor-pointer"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Edit
              </button>
            )}
          </div>
          <p className="text-xs font-bold text-slate-800">{data.address || 'Coordinates captured'}</p>
          {data.lat && data.lng && (
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              GPS: {data.lat.toFixed(6)}, {data.lng.toFixed(6)}
            </p>
          )}
        </div>
      </div>

      {/* ── Duplicate Detected Modal ── */}
      <AnimatePresence>
        {showDuplicateModal && nearbyComplaints.length > 0 && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40"
              style={{ background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)' }}
              onClick={onDismissDuplicate}
            />
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 30 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
              style={{ padding: '0 1rem' }}
            >
              <div className="glass-card p-6 space-y-5">
                {/* Header */}
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(245,158,11,0.1)' }}
                  >
                    <AlertTriangle size={20} style={{ color: '#f59e0b' }} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--color-text-primary)' }}>
                      Potential Duplicate Detected
                    </h3>
                    <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                      {nearbyComplaints.length} similar complaint{nearbyComplaints.length > 1 ? 's' : ''} already exist within 500 m of your location. Consider upvoting instead.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissDuplicate}
                    className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
                    style={{ color: 'var(--color-text-secondary)', cursor: 'pointer', border: 'none', background: 'none' }}
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Existing complaints list */}
                <div className="space-y-2.5">
                  {nearbyComplaints.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-3 p-3 rounded-xl"
                      style={{ background: '#f8fafc', border: '1px solid var(--color-border)' }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>
                          {c.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className="text-xs px-1.5 py-0.5 rounded font-semibold capitalize bg-blue-50 text-blue-800 border border-blue-100"
                          >
                            {c.status}
                          </span>
                          <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                            ~{c.distance}m away
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpvote(c.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:scale-105"
                        style={{
                          background: 'rgba(37,99,235,0.1)',
                          border: '1px solid rgba(37,99,235,0.2)',
                          color: 'var(--color-primary)',
                          fontFamily: 'Outfit, sans-serif',
                          cursor: 'pointer',
                        }}
                      >
                        <ThumbsUp size={12} />
                        {c.upvotes}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onDismissDuplicate}
                    className="btn-secondary"
                    style={{
                      fontFamily: 'Outfit, sans-serif',
                      padding: '0.625rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    Submit Anyway
                  </button>
                  <a
                    href="/complaints"
                    className="btn-primary"
                    style={{
                      fontFamily: 'Outfit, sans-serif',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      padding: '0.625rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    <ExternalLink size={13} />
                    View Board
                  </a>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
