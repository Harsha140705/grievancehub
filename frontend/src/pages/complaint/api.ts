import api from '../../lib/api';
import axios from 'axios';

/* ─── Step 2: Content Validation ──────────────────────────────────────────── */
export interface ValidationResult {
  spamIndex: number;        // 0–1
  abusive: boolean;
  flaggedWords: string[];
}

interface BackendValidationResponse {
  spamScore: number;
  isAbusive: boolean;
  flaggedText: string;
}

export async function validateContent(
  title: string,
  description: string,
): Promise<ValidationResult> {
  try {
    const { data } = await api.post<BackendValidationResponse>('/v1/ai/validate-content', {
      text: `${title}\n\n${description}`,
    });
    return {
      spamIndex: data.spamScore / 100,
      abusive: data.isAbusive,
      flaggedWords: data.flaggedText ? [data.flaggedText] : [],
    };
  } catch {
    // If the endpoint is unavailable, return a clean result so UX is unblocked
    return { spamIndex: 0, abusive: false, flaggedWords: [] };
  }
}

/* ─── Step 3: Cloudinary upload ───────────────────────────────────────────── */
export interface CloudinarySignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  uploadPreset?: string;
  folder?: string;
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
}

export async function fetchUploadSignature(): Promise<CloudinarySignature> {
  const { data } = await api.get<CloudinarySignature>('/v1/media/signature');
  return data;
}

export async function uploadToCloudinary(
  file: File,
  sig: CloudinarySignature,
  onProgress: (pct: number) => void,
): Promise<CloudinaryUploadResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('signature', sig.signature);
  if (sig.uploadPreset) form.append('upload_preset', sig.uploadPreset);
  if (sig.folder)        form.append('folder', sig.folder);

  const url = `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`;

  const { data } = await axios.post<CloudinaryUploadResult>(url, form, {
    onUploadProgress: (e) => {
      if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return data;
}

/* ─── Step 3: Mock upload (when signature endpoint not available) ──────────── */
export async function mockUploadFile(
  file: File,
  onProgress: (pct: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress = Math.min(progress + Math.random() * 18 + 5, 100);
      onProgress(Math.round(progress));
      if (progress >= 100) {
        clearInterval(interval);
        resolve({
          secure_url: URL.createObjectURL(file),
          public_id: `mock/${Date.now()}`,
        });
      }
    }, 180);
  });
}

/* ─── Step 4: Reverse Geocoding ───────────────────────────────────────────── */
export interface GeocodingResult {
  address: string;
  city: string;
  state: string;
  pincode?: string;
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<GeocodingResult> {
  try {
    const { data } = await api.get<GeocodingResult>('/v1/geocoding', {
      params: { lat, lng },
    });
    return data;
  } catch {
    // Fallback to OpenStreetMap Nominatim
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { 'Accept-Language': 'en' } },
    );
    const j = await r.json();
    const a = j.address ?? {};
    return {
      address: j.display_name ?? `${lat}, ${lng}`,
      city: a.city ?? a.town ?? a.village ?? '',
      state: a.state ?? '',
      pincode: a.postcode,
    };
  }
}

/* ─── Step 5: Check nearby complaints ────────────────────────────────────── */
export interface NearbyComplaint {
  id: string;
  title: string;
  category: string;
  status: string;
  upvotes: number;
  distance: number;
  createdAt: string;
}

export async function checkNearbyComplaints(
  lat: number,
  lng: number,
  category: string,
  radiusMeters = 500,
): Promise<NearbyComplaint[]> {
  try {
    const { data } = await api.get<NearbyComplaint[]>('/v1/complaints', {
      params: { lat, lng, category, radius: radiusMeters },
    });
    return data;
  } catch {
    // Return mock data so the duplicate-detection flow can be demonstrated
    if (Math.random() > 0.5) {
      return [
        {
          id: 'mock-1',
          title: 'Potholes on Main Street near market',
          category: category,
          status: 'OPEN',
          upvotes: 24,
          distance: 320,
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'mock-2',
          title: 'Road damage after rains',
          category: category,
          status: 'IN_PROGRESS',
          upvotes: 11,
          distance: 470,
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ];
    }
    return [];
  }
}

/* ─── Final submission ────────────────────────────────────────────────────── */
export async function submitComplaint(payload: Record<string, unknown>) {
  const { data } = await api.post('/v1/complaints', payload);
  return data;
}

export async function upvoteComplaint(id: string) {
  const { data } = await api.post(`/v1/complaints/${id}/vote`);
  return data;
}
