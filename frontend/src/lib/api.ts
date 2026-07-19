import axios from 'axios';

// ─── Base URL driven by env variable ────────────────────────
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

// ─── Request Interceptor: attach JWT ────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('gh_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor: handle 401 ────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear all credentials from storage
      localStorage.removeItem('gh_token');
      localStorage.removeItem('gh_user');
      // Redirect to login — using window.location so it works outside React tree
      window.location.replace('/auth');
    }
    return Promise.reject(error);
  }
);

export default api;

// ─── Auth API helpers ────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'citizen' | 'officer' | 'admin';
  sector?: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'citizen' | 'officer' | 'admin';
    sector?: string;
  };
}

export interface BackendAuthResponse {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: 'citizen' | 'officer' | 'admin';
  sector?: 'food' | 'education' | 'roads' | 'electricity';
}

export const authApi = {
  login: async (data: LoginPayload) => {
    const res = await api.post<BackendAuthResponse>('/v1/auth/login', data);
    const mappedData: AuthResponse = {
      token: res.data.token,
      user: {
        id: res.data.userId,
        name: res.data.name,
        email: res.data.email,
        role: res.data.role,
        sector: res.data.sector,
      },
    };
    return { ...res, data: mappedData };
  },
  register: async (data: RegisterPayload) => {
    const res = await api.post<BackendAuthResponse>('/v1/auth/signup', data);
    const mappedData: AuthResponse = {
      token: res.data.token,
      user: {
        id: res.data.userId,
        name: res.data.name,
        email: res.data.email,
        role: res.data.role,
        sector: res.data.sector,
      },
    };
    return { ...res, data: mappedData };
  },
};

// ─── Complaints API Helpers ─────────────────────────────────
export interface FoodEscalationOfficer {
  id: string;
  name: string;
  email: string;
  phone: string;
  escalationLevel: number;
}

export interface ComplaintResponse {
  id: string;
  title: string;
  description: string;
  category: string;
  subCategory: string;
  status: 'submitted' | 'assigned' | 'in_progress' | 'resolved' | 'escalated' | 'escalated_to_max';
  severity: 'minor' | 'moderate' | 'major' | 'critical';
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  affectedArea: string;
  timeOfOccurrence: string;
  frequency: string;
  address: string;
  latitude: number;
  longitude: number;
  area?: string;
  city?: string;
  state?: string;
  escalationLevel: number;
  createdAt: string;
  resolvedAt?: string;
  assignedOfficerId?: string;
  assignedOfficerName?: string;
  escalationDeadline?: string;
  currentWorkProgress?: string;
  citizenId: string;
  citizenName: string;
  voteCount?: number;
}

export interface ComplaintDetailResponse {
  complaint: ComplaintResponse;
  voteCount: number;
  media: Array<{
    id: string;
    url: string;
    fileType: 'image' | 'video';
    sizeBytes: number;
    uploadedAt: string;
  }>;
}

export interface PaginatedComplaints {
  content: ComplaintResponse[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
}

export const complaintsApi = {
  list: (params?: { category?: string; status?: string; query?: string; page?: number; size?: number; sort?: string }) =>
    api.get<PaginatedComplaints>('/v1/complaints', { params }),
  getDetail: (id: string) =>
    api.get<ComplaintDetailResponse>(`/v1/complaints/${id}`),
  upvote: (id: string) =>
    api.post<{ message: string }>(`/v1/complaints/${id}/vote`),
  getEscalationOfficers: () =>
    api.get<FoodEscalationOfficer[]>('/v1/complaints/officers'),
  getAssigned: () =>
    api.get<ComplaintResponse[]>('/v1/complaints/assigned'),
  updateProgress: (id: string, currentWorkProgress: string) =>
    api.put<ComplaintResponse>(`/v1/complaints/${id}/progress`, { currentWorkProgress }),
  resolve: (id: string) =>
    api.post<ComplaintResponse>(`/v1/complaints/${id}/resolve`),
};
