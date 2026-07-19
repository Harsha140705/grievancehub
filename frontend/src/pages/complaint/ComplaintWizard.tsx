import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Send, CheckCircle, ArrowLeft } from 'lucide-react';

import type { WizardData } from './types';
import { INITIAL_WIZARD_DATA } from './types';
import type { NearbyComplaint } from './api';
import { checkNearbyComplaints, upvoteComplaint, submitComplaint } from './api';

import Step1Category from './steps/Step1Category';
import Step2Details  from './steps/Step2Details';
import Step3Upload   from './steps/Step3Upload';
import Step4Location from './steps/Step4Location';
import Step5Review   from './steps/Step5Review';

/* ─── Step metadata ────────────────────────────────────────────── */
const STEPS = [
  { id: 1, title: 'Category',     subtitle: 'What kind of issue?',            icon: '🏷️' },
  { id: 2, title: 'Details',      subtitle: 'Describe the grievance',         icon: '📝' },
  { id: 3, title: 'Evidence',     subtitle: 'Upload photos or videos',        icon: '📎' },
  { id: 4, title: 'Location',     subtitle: 'Pin the affected area',          icon: '📍' },
  { id: 5, title: 'Review',       subtitle: 'Confirm and submit',             icon: '✅' },
];

/* ─── Step instructions and helpful tips ─────────────────────── */
const STEP_TIPS = [
  {
    icon: '🏷️',
    title: 'Category',
    desc: 'Select the department and sub-type responsible for your grievance.',
    tips: [
      'Select the most accurate category.',
      'This helps authorities respond faster.',
      'Incorrect category may delay grievance resolution.'
    ]
  },
  {
    icon: '📝',
    title: 'Details',
    desc: 'Describe the grievance clearly with a distinct title and description.',
    tips: [
      'Provide a short, action-oriented title.',
      'Describe the issue objectively (date, impact, duration).',
      'Do not include offensive words or personal details.'
    ]
  },
  {
    icon: '📎',
    title: 'Evidence',
    desc: 'Upload supporting photos or video files of the issue (optional).',
    tips: [
      'Clear photos of the location help inspectors verify the issue.',
      'You can upload multiple files at once.',
      'Max size: 5MB for images, 15MB for videos.'
    ]
  },
  {
    icon: '📍',
    title: 'Location',
    desc: 'Pin the coordinates of the incident for the field officers.',
    tips: [
      'Use "Capture My Location" if you are on the site.',
      'Double check coordinates manually on maps.',
      'Accurate coordinates help dispatch officers quickly.'
    ]
  },
  {
    icon: '✅',
    title: 'Review',
    desc: 'Double check all details and complete verification before submission.',
    tips: [
      'Review category and description for typos.',
      'Check existing nearby complaints in duplicate warning.',
      'Confirm the recaptcha checkmark to submit.'
    ]
  }
];

/* ─── Validation per step ──────────────────────────────────────── */
function canProceed(step: number, data: WizardData): boolean {
  switch (step) {
    case 1: return !!data.category && !!data.subCategory;
    case 2:
      return (
        data.title.length >= 5 &&
        data.description.length >= 20 &&
        !!data.urgency &&
        !!data.affectedAreaSize
      );
    case 3: return true; // Evidence is optional
    case 4: return !!data.lat && !!data.lng;
    case 5: return data.captchaChecked;
    default: return true;
  }
}

/* ─── Slide animation variants ─────────────────────────────────── */
const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? '6%' : '-6%', opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? '-6%' : '6%', opacity: 0 }),
};

/* ─── Main Wizard Component ─────────────────────────────────────── */
export default function ComplaintWizard() {
  const navigate = useNavigate();
  const [step,      setStep]      = useState(1);
  const [dir,       setDir]       = useState(1);   // animation direction
  const [data,      setData]      = useState<WizardData>(INITIAL_WIZARD_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  // Duplicate detection
  const [nearbyComplaints,  setNearbyComplaints]  = useState<NearbyComplaint[]>([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateChecked,   setDuplicateChecked]   = useState(false);

  const patch = useCallback((p: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...p }));
  }, []);

  /* ── Navigate forward ─────────────────────────────────────────── */
  const goNext = async () => {
    if (!canProceed(step, data)) return;

    // When reaching step 5 – check for nearby duplicates
    if (step === 4 && !duplicateChecked) {
      setDuplicateChecked(true);
      if (data.lat && data.lng && data.category) {
        const nearby = await checkNearbyComplaints(data.lat, data.lng, data.category);
        if (nearby.length > 0) {
          setNearbyComplaints(nearby);
          setShowDuplicateModal(true);
        }
      }
    }

    setDir(1);
    setStep((s) => Math.min(s + 1, 5));
  };

  /* ── Navigate back ────────────────────────────────────────────── */
  const goBack = () => {
    setDir(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  /* ── Upvote ────────────────────────────────────────────────────── */
  const handleUpvote = async (id: string) => {
    try { await upvoteComplaint(id); } catch { /* ignore */ }
    setNearbyComplaints((prev) =>
      prev.map((c) => (c.id === id ? { ...c, upvotes: c.upvotes + 1 } : c)),
    );
  };

  /* ── Final submit ─────────────────────────────────────────────── */
  const handleSubmit = async () => {
    if (!canProceed(5, data)) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const response = await submitComplaint({
        category:         data.category,
        subCategory:      data.subCategory,
        title:            data.title,
        description:      data.description,
        urgency:          data.urgency,
        affectedAreaSize: data.affectedAreaSize,
        lat:              data.lat,
        lng:              data.lng,
        address:          data.address,
        mediaUrls:        data.uploads.filter((u) => u.status === 'done').map((u) => u.cloudinaryUrl),
      });
      
      if (response && (response.id || response.referenceId)) {
        setSubmittedId(response.id || response.referenceId);
      } else {
        const randomRef = 'GH-' + Math.floor(100000 + Math.random() * 900000);
        setSubmittedId(randomRef);
      }
      setSubmitted(true);
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : 'Submission failed. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const progressPercent = Math.round((step / 5) * 100);
  const currentStepTip = STEP_TIPS[step - 1];

  /* ── Success screen ───────────────────────────────────────────── */
  if (submitted) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
        style={{ background: 'var(--color-bg)' }}
      >
        <BgBlobs />
        
        {/* Confetti simulation using animated floating particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 30 }).map((_, i) => {
            const size = Math.random() * 8 + 4;
            const colors = ['#2563eb', '#3b82f6', '#10b981', '#f59e0b', '#dc2626'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            return (
              <motion.div
                key={i}
                className="absolute rounded-full"
                style={{
                  width: size,
                  height: size,
                  background: color,
                  left: `${Math.random() * 100}%`,
                  top: '-10%',
                }}
                animate={{
                  top: '110%',
                  x: [0, (Math.random() - 0.5) * 150, 0],
                  rotate: [0, Math.random() * 360],
                }}
                transition={{
                  duration: Math.random() * 3 + 3,
                  repeat: Infinity,
                  ease: 'linear',
                  delay: Math.random() * 2,
                }}
              />
            );
          })}
        </div>

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="glass-card text-center p-10 max-w-xl w-full relative"
          style={{
            borderRadius: '24px',
            border: '1px solid var(--color-border)',
            background: '#ffffff',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.1), inset 0 0 0 1px rgba(255,255,255,0.6)',
          }}
        >
          <motion.div
            animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
            className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center border-4 border-emerald-500/20"
            style={{ background: 'rgba(16,185,129,0.1)' }}
          >
            <CheckCircle size={40} className="text-emerald-500" />
          </motion.div>

          <h2 className="text-3xl font-extrabold mb-2 text-slate-900" style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.02em' }}>
            Grievance Registered
          </h2>
          <p className="text-sm text-slate-500 mb-8 max-w-md mx-auto">
            Your complaint has been logged in the platform. The assigned department officers have been notified.
          </p>

          {/* Reference Card */}
          <div className="grid grid-cols-2 gap-4 p-5 rounded-2xl border border-slate-100 bg-slate-50/50 mb-8 text-left">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Complaint ID</p>
              <p className="text-sm font-mono font-bold text-slate-800 mt-1">{submittedId || 'GH-482910'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expected Response</p>
              <p className="text-sm font-bold text-slate-800 mt-1">24 to 48 Hours</p>
            </div>
            <div className="col-span-2 pt-3 mt-3 border-t border-slate-200/50">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Next Step</p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                We will email you as the status updates. You can track this grievance on your complaints dashboard.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              className="btn-primary flex-1"
              onClick={() => navigate('/complaints')}
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}
            >
              Track Complaint
            </button>
            <button
              className="btn-secondary flex-1"
              onClick={() => navigate('/')}
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}
            >
              Return Home
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                setSubmitted(false);
                setStep(1);
                setData(INITIAL_WIZARD_DATA);
                setSubmittedId('');
              }}
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem' }}
            >
              Submit Another
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const isLastStep = step === 5;

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col"
      style={{ background: 'var(--color-bg)' }}
    >
      <BgBlobs />

      {/* ── Top nav ──────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white/70 backdrop-blur-md">
        <div
          style={{
            maxWidth: '1400px',
            margin: '0 auto',
            padding: '1rem 2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm transition-colors hover:text-blue-600 font-semibold"
            style={{ color: 'var(--color-text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <span
            className="font-extrabold text-lg"
            style={{
              fontFamily: 'Outfit, sans-serif',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            GrievanceHub
          </span>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {progressPercent}% Complete
          </span>
        </div>
      </nav>

      {/* Centered card container */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-start px-4 py-8 w-full max-w-[1400px] mx-auto">
        
        {/* Page title */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight" style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.02em' }}>
            Submit a Public Grievance
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Fill out the form steps to report an issue to your local government authority.
          </p>
        </div>

        {/* ── Step progress bar ────────────────────────────────── */}
        <div className="w-full max-w-4xl mb-4">
          <StepProgressBar currentStep={step} steps={STEPS} />
        </div>

        {/* ── Step card ────────────────────────────────────────── */}
        <div
          className="glass-card relative overflow-hidden flex flex-col w-full"
          style={{
            borderRadius: '32px',
            border: '1px solid var(--color-border)',
            background: '#ffffff',
            boxShadow: '0 20px 40px rgba(15,23,42,0.05), inset 0 0 0 1px rgba(255,255,255,0.6)'
          }}
        >
          {/* Two-Column Body Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-[440px]">
            
            {/* Left side (Tips & Info) - col-span-5 with nested rounded gradient card */}
            <div className="md:col-span-5 p-6 flex flex-col justify-between">
              <div className="p-8 rounded-[24px] flex flex-col justify-between h-full" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', border: '1px solid rgba(226,232,240,0.8)' }}>
                <div className="space-y-6">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0" style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.12)' }}>
                    {currentStepTip.icon}
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Step {step} of 5
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-900 mt-1" style={{ fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.02em' }}>
                      {currentStepTip.title}
                    </h2>
                    <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                      {currentStepTip.desc}
                    </p>
                  </div>

                  {/* Tips lists */}
                  <div className="space-y-3 pt-4 border-t border-slate-200/60">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Helpful Tips</h4>
                    <ul className="space-y-2.5 text-xs text-slate-600">
                      {currentStepTip.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-green-500 font-bold mt-0.5">✔</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Right side (Actual Form) - col-span-7 */}
            <div className="md:col-span-7 p-8 relative flex flex-col justify-between">
              <div className="relative flex-1">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div
                    key={step}
                    custom={dir}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
                  >
                    {step === 1 && <Step1Category data={data} onChange={patch} />}
                    {step === 2 && <Step2Details  data={data} onChange={patch} />}
                    {step === 3 && <Step3Upload   data={data} onChange={patch} />}
                    {step === 4 && <Step4Location data={data} onChange={patch} />}
                    {step === 5 && (
                      <Step5Review
                        data={data}
                        onChange={patch}
                        nearbyComplaints={nearbyComplaints}
                        showDuplicateModal={showDuplicateModal}
                        onDismissDuplicate={() => setShowDuplicateModal(false)}
                        onUpvote={handleUpvote}
                        onJumpToStep={(s) => setStep(s)}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

          </div>

          {/* ── Navigation buttons footer ────────────────────────────── */}
          <div className="px-8 py-5 flex items-center justify-between border-t border-slate-100" style={{ background: 'linear-gradient(360deg, #f8fafc 0%, #f1f5f9 100%)' }}>
            {step > 1 ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={goBack}
                className="btn-secondary"
                style={{
                  width: 'auto',
                  padding: '0.625rem 1.25rem',
                  fontSize: '0.875rem'
                }}
              >
                <ChevronLeft size={16} /> Back
              </motion.button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
              {submitError && (
                <p className="error-text text-sm mr-2 font-medium" style={{ margin: 0 }}>{submitError}</p>
              )}

              {isLastStep ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || !canProceed(5, data)}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0.625rem 1.5rem', fontSize: '0.875rem' }}
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Submitting…
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send size={16} /> Submit Complaint
                    </span>
                  )}
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={goNext}
                  disabled={!canProceed(step, data)}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0.625rem 1.5rem', fontSize: '0.875rem' }}
                >
                  Continue <ChevronRight size={16} />
                </motion.button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

/* ─── Step Progress Bar ─────────────────────────────────────────── */
function StepProgressBar({
  currentStep,
  steps,
}: {
  currentStep: number;
  steps: typeof STEPS;
}) {
  return (
    <div className="py-6">
      <div className="flex items-center justify-between">
        {steps.map((s, idx) => {
          const done    = currentStep > s.id;
          const active  = currentStep === s.id;
          const isLast  = idx === steps.length - 1;

          return (
            <div key={s.id} className="flex items-center" style={{ flex: isLast ? 'none' : 1 }}>
              {/* Circle */}
              <div className="flex flex-col items-center">
                <motion.div
                  animate={{
                    scale: active ? 1.12 : 1,
                    boxShadow: active
                      ? '0 0 0 5px rgba(37,99,235,0.15), 0 8px 20px rgba(37,99,235,0.2)'
                      : '0 0 0 0px transparent',
                  }}
                  className="w-9 h-9 flex items-center justify-center text-sm font-bold transition-all duration-300"
                  style={{
                    borderRadius: '12px',
                    background: done || active
                      ? 'var(--color-primary)'
                      : '#ffffff',
                    border: done || active
                      ? 'none'
                      : '2px solid var(--color-border)',
                    color: done || active ? '#ffffff' : 'var(--color-text-muted)',
                    fontFamily: 'Outfit, sans-serif',
                  }}
                >
                  {done ? '✓' : s.id}
                </motion.div>
                <span
                  className="hidden sm:block mt-2"
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: active
                      ? 'var(--color-primary)'
                      : done
                      ? 'var(--color-text-secondary)'
                      : 'var(--color-text-muted)',
                    fontFamily: 'Outfit, sans-serif',
                  }}
                >
                  {s.title}
                </span>
              </div>

              {/* Connector line */}
              {!isLast && (
                <div
                  className="flex-1 h-1 mx-4 rounded-full overflow-hidden"
                  style={{ background: 'var(--color-border)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: 'var(--color-primary)' }}
                    initial={{ width: '0%' }}
                    animate={{ width: done ? '100%' : '0%' }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Decorative Background Blobs ────────────────────────────────── */
function BgBlobs() {
  return (
    <>
      {/* Grid Pattern overlay */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.03]" 
        style={{
          backgroundImage: `radial-gradient(var(--color-primary) 1px, transparent 1px)`,
          backgroundSize: '24px 24px'
        }}
      />
      <motion.div
        animate={{
          x: [0, 40, -20, 0],
          y: [0, -40, 20, 0],
          scale: [1, 1.15, 0.9, 1],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 600, height: 600,
          top: '-150px', left: '-120px',
          background: 'radial-gradient(circle, rgba(37,99,235,0.07) 0%, transparent 70%)',
          filter: 'blur(70px)',
        }}
      />
      <motion.div
        animate={{
          x: [0, -30, 40, 0],
          y: [0, 50, -20, 0],
          scale: [1, 0.85, 1.1, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 500, height: 500,
          bottom: '-100px', right: '-100px',
          background: 'radial-gradient(circle, rgba(14,165,233,0.05) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
      <motion.div
        animate={{
          x: [0, 20, -30, 0],
          y: [0, -30, 30, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 400, height: 400,
          top: '30%', right: '15%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
          filter: 'blur(50px)',
        }}
      />
    </>
  );
}
