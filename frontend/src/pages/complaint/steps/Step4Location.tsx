import { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Search, Loader } from 'lucide-react';
import type { WizardData } from '../types';
import { reverseGeocode } from '../api';

interface Props {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
}

export default function Step4Location({ data, onChange }: Props) {
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError,   setGeoError]   = useState('');
  const [geocoding,  setGeocoding]  = useState(false);

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        onChange({ lat, lng });
        setGeoLoading(false);
        // Auto reverse-geocode
        setGeocoding(true);
        try {
          const geo = await reverseGeocode(lat, lng);
          onChange({ address: geo.address });
        } finally {
          setGeocoding(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        setGeoError(err.message || 'Could not fetch location.');
      },
      { timeout: 10_000 },
    );
  };

  const handleReverseGeocode = async () => {
    if (!data.lat || !data.lng) return;
    setGeocoding(true);
    try {
      const geo = await reverseGeocode(data.lat, data.lng);
      onChange({ address: geo.address });
    } finally {
      setGeocoding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Map illustration */}
      <div
        className="relative rounded-2xl overflow-hidden flex items-center justify-center"
        style={{
          height: 180,
          background: 'linear-gradient(135deg, rgba(37,99,235,0.05), rgba(14,165,233,0.08))',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--glass-shadow)',
        }}
      >
        {/* Grid lines */}
        <svg className="absolute inset-0 w-full h-full opacity-35" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(37,99,235,0.15)" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        {data.lat && data.lng ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="relative flex flex-col items-center gap-2"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(37,99,235,0.2)', border: '2px solid var(--color-primary)' }}
            >
              <MapPin size={20} style={{ color: 'var(--color-primary)' }} />
            </motion.div>
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--color-text-primary)' }}>
                Location Pinned
              </p>
              <p className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                {data.lat.toFixed(6)}, {data.lng.toFixed(6)}
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
            <MapPin size={32} className="opacity-45" />
            <p className="text-sm font-semibold">No location captured yet</p>
          </div>
        )}
      </div>

      {/* Capture button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={captureLocation}
        disabled={geoLoading}
        className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border font-bold text-sm transition-all"
        style={{
          background: 'var(--color-surface)',
          borderColor: 'var(--color-primary)',
          color: 'var(--color-primary)',
          fontFamily: 'Outfit, sans-serif',
          opacity: geoLoading ? 0.6 : 1,
          cursor: geoLoading ? 'not-allowed' : 'pointer',
          boxShadow: 'var(--glass-shadow)',
        }}
      >
        {geoLoading ? (
          <Loader size={16} className="animate-spin" />
        ) : (
          <Navigation size={16} />
        )}
        {geoLoading ? 'Fetching location…' : 'Capture My Location'}
      </motion.button>

      {geoError && (
        <p className="error-text">{geoError}</p>
      )}

      {/* Manual lat/lng */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Latitude</label>
          <input
            type="number"
            step="any"
            className="input-base"
            placeholder="28.6139"
            value={data.lat ?? ''}
            onChange={(e) => onChange({ lat: parseFloat(e.target.value) || null })}
          />
        </div>
        <div>
          <label className="form-label">Longitude</label>
          <input
            type="number"
            step="any"
            className="input-base"
            placeholder="77.2090"
            value={data.lng ?? ''}
            onChange={(e) => onChange({ lng: parseFloat(e.target.value) || null })}
          />
        </div>
      </div>

      {/* Address */}
      <div>
        <label className="form-label flex items-center gap-2">
          <Search size={13} className="text-blue-600" />
          Address
          {geocoding && (
            <span className="ml-auto flex items-center gap-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <Loader size={12} className="animate-spin" /> Fetching address…
            </span>
          )}
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            className="input-base"
            placeholder="Address will auto-fill from coordinates…"
            value={data.address}
            onChange={(e) => onChange({ address: e.target.value })}
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleReverseGeocode}
            disabled={!data.lat || !data.lng || geocoding}
            title="Reverse geocode"
            className="shrink-0 px-3 rounded-xl border flex items-center justify-center transition-all"
            style={{
              borderColor: 'var(--color-border)',
              background: '#ffffff',
              color: 'var(--color-text-secondary)',
              cursor: !data.lat || !data.lng ? 'not-allowed' : 'pointer',
              opacity: !data.lat || !data.lng ? 0.5 : 1,
              boxShadow: 'var(--glass-shadow)',
            }}
          >
            {geocoding ? <Loader size={16} className="animate-spin" /> : <Search size={16} />}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
