import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, Image, Film, CheckCircle, AlertCircle } from 'lucide-react';
import type { WizardData, UploadedFile } from '../types';
import { fetchUploadSignature, uploadToCloudinary, mockUploadFile } from '../api';

const IMAGE_MAX = 5 * 1024 * 1024;  // 5 MB
const VIDEO_MAX = 15 * 1024 * 1024; // 15 MB

function isVideo(file: File) {
  return file.type.startsWith('video/');
}

function formatBytes(bytes: number) {
  return bytes < 1_000_000
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1_048_576).toFixed(1)} MB`;
}

interface Props {
  data: WizardData;
  onChange: (patch: Partial<WizardData>) => void;
}

export default function Step3Upload({ data, onChange }: Props) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const updateFile = useCallback(
    (id: string, patch: Partial<UploadedFile>) => {
      onChange({
        uploads: data.uploads.map((u) => (u.id === id ? { ...u, ...patch } : u)),
      });
    },
    [data.uploads, onChange],
  );

  const processFile = useCallback(
    async (file: File) => {
      // Validate size
      const limit = isVideo(file) ? VIDEO_MAX : IMAGE_MAX;
      const entry: UploadedFile = {
        id: `${Date.now()}-${Math.random()}`,
        file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
        progress: 0,
        status: 'pending',
      };

      if (file.size > limit) {
        entry.status = 'error';
        entry.error = `File exceeds ${isVideo(file) ? '15 MB' : '5 MB'} limit.`;
        onChange({ uploads: [...data.uploads, entry] });
        return;
      }

      onChange({ uploads: [...data.uploads, entry] });

      // Attempt real Cloudinary upload, fall back to mock
      try {
        entry.status = 'uploading';
        updateFile(entry.id, { status: 'uploading' });

        let sig;
        try {
          sig = await fetchUploadSignature();
        } catch {
          sig = null;
        }

        let result;
        if (sig) {
          result = await uploadToCloudinary(file, sig, (pct) =>
            updateFile(entry.id, { progress: pct }),
          );
        } else {
          result = await mockUploadFile(file, (pct) =>
            updateFile(entry.id, { progress: pct }),
          );
        }

        updateFile(entry.id, {
          status: 'done',
          progress: 100,
          cloudinaryUrl: result.secure_url,
          publicId: result.public_id,
        });
      } catch (err: unknown) {
        updateFile(entry.id, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Upload failed.',
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.uploads],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      Array.from(e.dataTransfer.files).forEach((f) => processFile(f));
    },
    [processFile],
  );

  const removeFile = (id: string) => {
    const up = data.uploads.find((u) => u.id === id);
    if (up?.previewUrl) URL.revokeObjectURL(up.previewUrl);
    onChange({ uploads: data.uploads.filter((u) => u.id !== id) });
  };

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <motion.div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        animate={{ scale: dragging ? 1.015 : 1 }}
        transition={{ type: 'spring', stiffness: 300 }}
        onClick={() => inputRef.current?.click()}
        className="relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer py-12 px-6 transition-all"
        style={{
          borderColor: dragging ? 'var(--color-primary)' : 'var(--color-border)',
          background: dragging
            ? 'rgba(37,99,235,0.08)'
            : '#ffffff',
          boxShadow: 'var(--glass-shadow)',
        }}
      >
        <motion.div
          animate={{ y: dragging ? -6 : 0 }}
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: 'rgba(37,99,235,0.1)' }}
        >
          <Upload size={26} style={{ color: 'var(--color-primary)' }} />
        </motion.div>
        <div className="text-center">
          <p className="font-semibold text-sm" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--color-text-primary)' }}>
            {dragging ? 'Drop files here!' : 'Drag & drop or click to upload'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Images up to 5 MB · Videos up to 15 MB
          </p>
        </div>
        <div className="flex gap-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
          <span className="flex items-center gap-1"><Image size={12} /> JPG / PNG / WEBP</span>
          <span className="flex items-center gap-1"><Film size={12} /> MP4 / MOV / WEBM</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="absolute inset-0 opacity-0 cursor-pointer"
          onChange={(e) =>
            Array.from(e.target.files ?? []).forEach((f) => processFile(f))
          }
        />
      </motion.div>

      {/* File list */}
      <AnimatePresence>
        {data.uploads.length > 0 && (
          <div className="space-y-3">
            {data.uploads.map((up) => (
              <motion.div
                key={up.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: '#ffffff', border: '1px solid var(--color-border)', boxShadow: 'var(--glass-shadow)' }}
              >
                {/* Thumbnail */}
                <div
                  className="w-12 h-12 rounded-lg overflow-hidden flex items-center justify-center shrink-0"
                  style={{ background: '#f1f5f9' }}
                >
                  {up.previewUrl ? (
                    <img src={up.previewUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Film size={20} style={{ color: 'var(--color-text-muted)' }} />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className="text-sm truncate"
                      style={{ color: 'var(--color-text-primary)', fontWeight: 550 }}
                    >
                      {up.file.name}
                    </p>
                    {up.status === 'done' && <CheckCircle size={14} className="text-green-500 shrink-0" />}
                    {up.status === 'error' && <AlertCircle size={14} className="text-red-500 shrink-0" />}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                    {formatBytes(up.file.size)}
                  </p>
                  {/* Progress bar */}
                  {(up.status === 'uploading' || up.status === 'pending') && (
                    <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: '#f1f5f9' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: 'var(--color-primary)' }}
                        initial={{ width: 0 }}
                        animate={{ width: `${up.progress}%` }}
                        transition={{ ease: 'easeOut' }}
                      />
                    </div>
                  )}
                  {up.status === 'error' && (
                    <p className="text-xs text-red-600 mt-1">{up.error}</p>
                  )}
                </div>

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => removeFile(up.id)}
                  className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors hover:bg-red-50"
                  style={{ color: 'var(--color-text-secondary)', cursor: 'pointer', border: 'none', background: 'none' }}
                >
                  <X size={14} className="hover:text-red-600" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
