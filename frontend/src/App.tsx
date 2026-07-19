import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './context/AuthContext';

// ─── Pages (lazy imports replaced with direct for scaffold clarity) ──
import AuthPage             from './pages/AuthPage';
import CitizenHomePage      from './pages/CitizenHomePage';
import ComplaintsPage       from './pages/ComplaintsPage';
import OfficerDashboardPage from './pages/OfficerDashboardPage';
import ComplaintWizard      from './pages/complaint/ComplaintWizard';

// ─── Protected Route ─────────────────────────────────────────
function ProtectedRoute({ children, allowedRoles }: {
  children: ReactNode;
  allowedRoles?: string[];
}) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const fallback = user.role === 'officer' ? '/officer' : '/';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}

// ─── Auth Redirect Helper ────────────────────────────────────
function AuthRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <AuthPage />;
  }
  return <Navigate to={user?.role === 'officer' ? '/officer' : '/'} replace />;
}

// ─── App ─────────────────────────────────────────────────────
export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route
        path="/auth"
        element={<AuthRedirect />}
      />

      {/* Citizen */}
      <Route
        path="/"
        element={
          <ProtectedRoute allowedRoles={['citizen', 'admin']}>
            <CitizenHomePage />
          </ProtectedRoute>
        }
      />

      {/* Complaint Board */}
      <Route
        path="/complaints"
        element={
          <ProtectedRoute allowedRoles={['citizen', 'officer', 'admin']}>
            <ComplaintsPage />
          </ProtectedRoute>
        }
      />

      {/* Complaint Wizard */}
      <Route
        path="/complaint"
        element={
          <ProtectedRoute allowedRoles={['citizen', 'admin']}>
            <ComplaintWizard />
          </ProtectedRoute>
        }
      />

      {/* Officer Dashboard */}
      <Route
        path="/officer"
        element={
          <ProtectedRoute allowedRoles={['officer', 'admin']}>
            <OfficerDashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
