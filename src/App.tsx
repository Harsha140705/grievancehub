import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './components/Auth/AuthPage';
import Dashboard from './components/Dashboard/Dashboard';
import ComplaintForm from './components/Complaints/ComplaintForm';
import Analytics from './components/Analytics/Analytics';
import PlaceholderPage from './components/Placeholder/PlaceholderPage';
import Header from './components/Layout/Header';
import Chatbot from './components/Chatbot/Chatbot';
import { LocationData } from './services/locationService';
import { logTestAccounts } from './utils/testAccounts';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import { errorHandler } from './utils/errorHandler';
import PerformanceMonitor from './components/Performance/PerformanceMonitor';
import { initMobileOptimizations } from './utils/mobileOptimization';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? <>{children}</> : <Navigate to="/auth" replace />;
};

const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<LocationData | null>(null);

  const handleLocationDetected = (location: LocationData) => {
    setDetectedLocation(location);
    console.log('Location detected:', location);
  };

  if (!currentUser) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/complaint" element={
            <ProtectedRoute>
              <ComplaintForm />
            </ProtectedRoute>
          } />
          <Route path="/analytics" element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          } />
          <Route path="/chat" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Chat Support" 
                description="Get help from our AI assistant"
              />
            </ProtectedRoute>
          } />
          <Route path="/complaints" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="All Complaints" 
                description="View and manage all complaints"
              />
            </ProtectedRoute>
          } />
          <Route path="/manage" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Manage Complaints" 
                description="Update status and process complaints"
              />
            </ProtectedRoute>
          } />
          <Route path="/performance" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Performance Dashboard" 
                description="View your KPIs and metrics"
              />
            </ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Notifications" 
                description="Check alerts and updates"
              />
            </ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Admin Dashboard" 
                description="System overview and management"
              />
            </ProtectedRoute>
          } />
          <Route path="/admin/officers" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Officer Management" 
                description="Manage government officers"
              />
            </ProtectedRoute>
          } />
          <Route path="/admin/settings" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="System Settings" 
                description="Configure system parameters"
              />
            </ProtectedRoute>
          } />
          <Route path="/admin/reports" element={
            <ProtectedRoute>
              <PlaceholderPage 
                title="Reports" 
                description="Generate detailed reports"
              />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Chatbot */}
      <Chatbot 
        onOpenComplaintForm={() => setShowComplaintForm(true)}
        onLocationDetected={handleLocationDetected}
      />

      {/* Toast Notifications */}
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />

      {/* Performance Monitor (Development Only) */}
      <PerformanceMonitor />
    </div>
  );
};

const App: React.FC = () => {
  useEffect(() => {
    // Log test accounts in development
    if (process.env.NODE_ENV === 'development') {
      logTestAccounts();
    }
    
    // Initialize error handler
    console.log('🚀 Application started with error handling enabled');
    
    // Initialize mobile optimizations
    initMobileOptimizations();
  }, []);

  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
};

export default App;
