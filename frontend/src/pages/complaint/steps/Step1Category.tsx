import { motion } from 'framer-motion';
import { Tag, ChevronDown } from 'lucide-react';
import type { WizardData, Category } from '../types';
import { SUBCATEGORIES } from '../types';

const CATEGORIES: { value: Category; label: string; icon: string; color: string; desc: string }[] = [
  { value: 'food',        label: 'Food Safety',  icon: '🍱', color: '#f59e0b', desc: 'Hygiene, Quality, Street Vendors, Expiry' },
  { value: 'roads',       label: 'Roads & Infra', icon: '🛣️', color: '#ef4444', desc: 'Potholes, Blockages, Signals, Streetlights' },
  { value: 'electricity', label: 'Electricity',  icon: '⚡', color: '#eab308', desc: 'Power Cuts, Sparking Lines, Meter Faults' },
  { value: 'education',   label: 'Education',    icon: '📚', color: '#3b82f6', desc: 'Schools, admissions, infrastructure, facilities' },
];

interface Props {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
}

export default function Step1Category({ data, onChange }: Props) {
  const subOptions = data.category ? SUBCATEGORIES[data.category as Category] : [];

  return (
    <div className="space-y-8">
      <div>
        <label className="form-label mb-4 flex items-center gap-2">
          <Tag size={14} className="text-blue-600" />
          Select Category
        </label>
        <div className="grid grid-cols-2 gap-3">
          {CATEGORIES.map(({ value, label, icon, color, desc }) => {
            const selected = data.category === value;
            return (
              <motion.button
                key={value}
                type="button"
                onClick={() => onChange({ category: value, subCategory: '' })}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="relative flex flex-col p-5 rounded-2xl border text-left transition-all duration-200 justify-between min-h-[145px]"
                style={{
                  background: selected
                    ? `linear-gradient(135deg, ${color}08 0%, #ffffff 100%)`
                    : '#ffffff',
                  borderColor: selected ? color : 'var(--color-border)',
                  boxShadow: selected
                    ? `0 0 0 1px ${color}20, 0 10px 25px -5px ${color}15`
                    : 'var(--glass-shadow)',
                  cursor: 'pointer',
                }}
              >
                <div className="flex items-start justify-between w-full">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
                    style={{
                      background: selected ? `${color}15` : '#f8fafc',
                      border: `1px solid ${selected ? `${color}25` : 'var(--color-border)'}`,
                      transition: 'all 0.2s',
                    }}
                  >
                    {icon}
                  </div>
                  {selected ? (
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white font-bold shrink-0" style={{ background: color }}>
                      ✓
                    </span>
                  ) : (
                    <span className="text-slate-300 font-bold text-sm">→</span>
                  )}
                </div>
                <div className="mt-3 w-full">
                  <div
                    className="font-bold text-sm"
                    style={{
                      fontFamily: 'Outfit, sans-serif',
                      color: selected ? color : 'var(--color-text-primary)',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {label}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal font-medium line-clamp-2">
                    {desc}
                  </p>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-wider">
                    {SUBCATEGORIES[value].length} sub-types
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {data.category && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <label className="form-label mb-2 flex items-center gap-2">
            <ChevronDown size={14} className="text-blue-600" />
            Sub-category
          </label>
          <div className="relative">
            <select
              className="input-base appearance-none pr-10 cursor-pointer"
              value={data.subCategory}
              onChange={(e) => onChange({ subCategory: e.target.value })}
            >
              <option value="">— Select sub-category —</option>
              {subOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-text-muted)' }}
            />
          </div>
          {!data.subCategory && (
            <p className="error-text mt-1">Please choose a sub-category.</p>
          )}
        </motion.div>
      )}
    </div>
  );
}
