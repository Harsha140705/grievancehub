import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import DashboardStats from './DashboardStats';
import QuickActions from './QuickActions';
import RecentActivity from './RecentActivity';
import ComplaintCard from '../Complaints/ComplaintCard';
import ComplaintForm from '../Complaints/ComplaintForm';
import ComplaintTracking from '../Complaints/ComplaintTracking';
import AllComplaints from '../Complaints/AllComplaints';
import OfficerDashboard from '../Officer/OfficerDashboard';
import Chatbot from '../Chatbot/Chatbot';
import { useComplaints } from '../../hooks/useComplaints';
import { Loader2, TrendingUp, Users, Bell, Search, List } from 'lucide-react';

const Dashboard: React.FC = React.memo(() => {
  const { currentUser } = useAuth();
  const { complaints, loading } = useComplaints();
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [showComplaintTracking, setShowComplaintTracking] = useState(false);
  const [showAllComplaints, setShowAllComplaints] = useState(false);

  const { greeting, message } = useMemo(() => {
    const timeOfDay = new Date().getHours();
    let greeting = 'Good morning';
    
    if (timeOfDay >= 12 && timeOfDay < 17) greeting = 'Good afternoon';
    else if (timeOfDay >= 17) greeting = 'Good evening';

    const roleMessages = {
      citizen: 'Ready to make your voice heard?',
      officer: 'Let\'s make a difference in your sector.',
      admin: 'Your oversight shapes better governance.'
    };

    return {
      greeting,
      message: roleMessages[currentUser?.role || 'citizen']
    };
  }, [currentUser?.role]);

  const recentComplaints = useMemo(() => complaints.slice(0, 3), [complaints]);

  // Show OfficerDashboard for food department officers
  if (currentUser?.role === 'officer' && currentUser.sector === 'food') {
    return <OfficerDashboard />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-4 sm:p-8 text-white relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">
              {greeting}, {currentUser?.name}! 👋
            </h1>
            <p className="text-blue-100 text-base sm:text-lg mb-6">{message}</p>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm">System Online</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4" />
                <span className="text-sm">16 Officers Active</span>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm">92% Resolution Rate</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Floating Elements */}
        <motion.div
          animate={{ y: [-5, 5, -5] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-4 right-8 w-16 h-16 bg-white/10 rounded-full backdrop-blur-sm"
        />
        <motion.div
          animate={{ y: [5, -5, 5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-4 right-16 w-12 h-12 bg-white/10 rounded-full backdrop-blur-sm"
        />
      </motion.div>

      {/* Stats Grid */}
      <DashboardStats />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <QuickActions />
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>
      </div>

      {/* Recent Complaints */}
      {recentComplaints.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0">
            <h3 className="text-lg font-semibold text-gray-900">
              {currentUser?.role === 'citizen' ? 'Your Recent Complaints' : 'Recent Cases'}
            </h3>
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setShowComplaintTracking(true)}
                className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                <Search className="w-4 h-4" />
                <span>Track Complaint</span>
              </button>
              <button 
                onClick={() => setShowAllComplaints(true)}
                className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                <List className="w-4 h-4" />
                <span>View All</span>
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {recentComplaints.map((complaint) => (
              <ComplaintCard key={complaint.id} complaint={complaint} />
            ))}
          </div>
        </motion.div>
      )}

      {/* AI Assistant Prompt */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl p-6 border border-purple-100"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center">
            <Bell className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 mb-1">Need Help?</h4>
            <p className="text-gray-600 text-sm">
              Our AI assistant is here to help you navigate the system, check FAQs, or guide you through the complaint process.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowComplaintForm(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            Chat Now
          </motion.button>
        </div>
      </motion.div>

      {/* Chatbot */}
      <Chatbot 
        onOpenComplaintForm={() => setShowComplaintForm(true)}
        onLocationDetected={(location) => {
          console.log('Location detected from chatbot:', location);
          // You can store this location for use in complaint form
        }}
      />

      {/* Complaint Form Modal */}
      {showComplaintForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <ComplaintForm />
          </div>
        </div>
      )}

      {/* Complaint Tracking Modal */}
      {showComplaintTracking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <ComplaintTracking onBack={() => setShowComplaintTracking(false)} />
          </div>
        </div>
      )}

      {/* All Complaints Modal */}
      {showAllComplaints && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-7xl w-full max-h-[90vh] overflow-y-auto">
            <AllComplaints onBack={() => setShowAllComplaints(false)} />
          </div>
        </div>
      )}
    </div>
  );
});

export default Dashboard;