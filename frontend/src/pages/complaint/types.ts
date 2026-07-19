// ─── Wizard shared types ───────────────────────────────────────────────────

export type Category = 'food' | 'roads' | 'electricity' | 'education';

export const SUBCATEGORIES: Record<Category, string[]> = {
  food: ['Adulteration', 'Short Weight', 'Expired Products', 'Unhygienic Conditions', 'Price Gouging'],
  roads: ['Potholes', 'Broken Footpath', 'Street Light Failure', 'Road Flooding', 'Traffic Signal Fault'],
  electricity: ['Power Outage', 'Voltage Fluctuation', 'Meter Tampering', 'Illegal Connection', 'Billing Error'],
  education: ['Absentee Teachers', 'School Infrastructure', 'Mid-Day Meal', 'Fee Irregularity', 'Exam Misconduct'],
};

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'emergency';

export interface UploadedFile {
  id: string;
  file: File;
  previewUrl: string;
  cloudinaryUrl?: string;
  publicId?: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  error?: string;
}

export interface WizardData {
  // Step 1
  category: Category | '';
  subCategory: string;
  // Step 2
  title: string;
  description: string;
  urgency: UrgencyLevel | '';
  affectedAreaSize: string;
  // Step 3
  uploads: UploadedFile[];
  // Step 4
  lat: number | null;
  lng: number | null;
  address: string;
  // Step 5
  captchaChecked: boolean;
}

export const INITIAL_WIZARD_DATA: WizardData = {
  category: '',
  subCategory: '',
  title: '',
  description: '',
  urgency: '',
  affectedAreaSize: '',
  uploads: [],
  lat: null,
  lng: null,
  address: '',
  captchaChecked: false,
};

export interface ExistingComplaint {
  id: string;
  title: string;
  category: string;
  status: string;
  upvotes: number;
  distance: number; // metres
  createdAt: string;
}
