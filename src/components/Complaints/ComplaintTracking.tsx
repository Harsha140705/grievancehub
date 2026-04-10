import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Trash2, 
  Copy,
  MapPin,
  User,
  Calendar,
  TrendingUp,
  BarChart3,
  FileText,
  ArrowRight,
  RefreshCw,
  Eye,
  Download
} from 'lucide-react';
import { complaintTrackingService, ComplaintDetails, TrackingStatus } from '../../services/complaintTrackingService';
import { useAuth } from '../../contexts/AuthContext';
import EscalationTracking from './EscalationTracking';
import toast from 'react-hot-toast';

interface ComplaintTrackingProps {
  onBack?: () => void;
}

const ComplaintTracking: React.FC<ComplaintTrackingProps> = ({ onBack }) => {
  const { currentUser } = useAuth();
  const [searchId, setSearchId] = useState('');
  const [complaintDetails, setComplaintDetails] = useState<ComplaintDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSearch = async () => {
    if (!searchId.trim()) {
      toast.error('Please enter a complaint ID');
      return;
    }

    setIsLoading(true);
    try {
      const details = await complaintTrackingService.getComplaintDetails(searchId.trim());
      if (details) {
        setComplaintDetails(details);
        toast.success('Complaint found!');
      } else {
        toast.error('Complaint not found. Please check the ID.');
        setComplaintDetails(null);
      }
    } catch (error) {
      console.error('Error searching complaint:', error);
      toast.error('Error searching complaint');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteComplaint = async () => {
    if (!complaintDetails || !currentUser) return;

    setIsDeleting(true);
    try {
      await complaintTrackingService.deleteComplaint(complaintDetails.id, currentUser.id);
      toast.success('Complaint deleted successfully');
      setComplaintDetails(null);
      setSearchId('');
      setShowDeleteConfirm(false);
    } catch (error: any) {
      console.error('Error deleting complaint:', error);
      toast.error(error.message || 'Error deleting complaint');
    } finally {
      setIsDeleting(false);
    }
  };

  const copyComplaintId = () => {
    if (complaintDetails) {
      navigator.clipboard.writeText(complaintDetails.id);
      toast.success('Complaint ID copied to clipboard');
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      'submitted': 'bg-blue-500',
      'assigned': 'bg-yellow-500',
      'in-progress': 'bg-orange-500',
      'under-review': 'bg-purple-500',
      'resolved': 'bg-green-500',
      'closed': 'bg-gray-500'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-500';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted': return <FileText className="w-4 h-4" />;
      case 'assigned': return <User className="w-4 h-4" />;
      case 'in-progress': return <RefreshCw className="w-4 h-4" />;
      case 'under-review': return <Eye className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'closed': return <CheckCircle className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Complaint Tracking</h1>
          <p className="text-gray-600 mt-2">Track your complaint status and progress</p>
        </div>
        {onBack && (
          <button
            onClick={onBack}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            ← Back
          </button>
        )}
      </div>

      {/* Search Section */}
      {!complaintDetails && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-8"
        >
          <div className="text-center mb-6">
            <Search className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Track Your Complaint</h2>
            <p className="text-gray-600">Enter your complaint ID to view detailed status and progress</p>
          </div>

          <div className="flex space-x-4 max-w-md mx-auto">
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter Complaint ID (e.g., ROADS-MUMBAI-2024-001)"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
            </button>
          </div>

          <div className="mt-4 text-center">
            <p className="text-sm text-gray-500">
              Don't have your complaint ID? Check your email for the confirmation message.
            </p>
          </div>
        </motion.div>
      )}

      {/* Complaint Details */}
      <AnimatePresence>
        {complaintDetails && complaintDetails.category && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Complaint Header */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className={`p-2 rounded-lg ${getStatusColor(complaintDetails?.currentStatus?.status || 'submitted')} text-white`}>
                      {getStatusIcon(complaintDetails?.currentStatus?.status || 'submitted')}
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{complaintDetails?.title || 'Untitled Complaint'}</h2>
                      <p className="text-gray-600">ID: {complaintDetails?.id || 'Unknown'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        Submitted {complaintDetails?.timeSinceSubmission || 'Unknown'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {complaintDetails?.location?.address || 'Location not specified'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <BarChart3 className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {complaintDetails?.category || 'Unknown'} - {complaintDetails?.subCategory || 'Unknown'}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-700 mb-4">{complaintDetails?.description || 'No description available'}</p>
                </div>

                <div className="flex flex-col space-y-2">
                  <button
                    onClick={copyComplaintId}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Copy ID"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  {complaintDetails?.canDelete && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="p-2 text-red-400 hover:text-red-600 transition-colors"
                      title="Delete Complaint"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Progress Tracking */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Progress Tracking</h3>
              
              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    {complaintDetails?.currentStatus?.stage || 'Unknown Stage'}
                  </span>
                  <span className="text-sm font-medium text-gray-700">
                    {complaintDetails?.currentStatus?.progress || 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${complaintDetails?.currentStatus?.progress || 0}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-3 rounded-full ${getStatusColor(complaintDetails?.currentStatus?.status || 'submitted')}`}
                  />
                </div>
              </div>

              {/* Current Status */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded-lg ${getStatusColor(complaintDetails?.currentStatus?.status || 'submitted')} text-white`}>
                    {getStatusIcon(complaintDetails?.currentStatus?.status || 'submitted')}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-blue-900 mb-1">
                      {complaintDetails?.currentStatus?.stage || 'Unknown Stage'}
                    </h4>
                    <p className="text-blue-800 text-sm mb-2">
                      {complaintDetails?.currentStatus?.description || 'No description available'}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-blue-700">
                      <span>Updated: {complaintDetails?.currentStatus?.timestamp?.toLocaleString() || 'Unknown'}</span>
                      {complaintDetails?.currentStatus?.estimatedCompletion && (
                        <span>
                          Est. Completion: {complaintDetails.currentStatus.estimatedCompletion.toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tracking History */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Tracking History</h4>
                {complaintDetails?.trackingHistory?.map((tracking, index) => (
                  <motion.div
                    key={tracking.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg"
                  >
                    <div className={`p-2 rounded-lg ${getStatusColor(tracking.status)} text-white`}>
                      {getStatusIcon(tracking.status)}
                    </div>
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900 mb-1">{tracking.stage}</h5>
                      <p className="text-gray-600 text-sm mb-2">{tracking.description}</p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span>{tracking.timestamp.toLocaleString()}</span>
                        {tracking.officerName && (
                          <span>Officer: {tracking.officerName}</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Escalation Tracking for Food Complaints */}
            {complaintDetails?.category === 'food' && (
              <div className="mb-6">
                <EscalationTracking complaint={complaintDetails} />
              </div>
            )}

            {/* Sector Progress */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sector Performance</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">Total Complaints</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{complaintDetails?.sectorProgress?.totalComplaints || 0}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-900">Resolved This Month</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">{complaintDetails?.sectorProgress?.resolvedThisMonth || 0}</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-900">Sector Efficiency</span>
                  </div>
                  <p className="text-2xl font-bold text-purple-600">{complaintDetails?.sectorProgress?.sectorEfficiency || 0}%</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Clock className="w-4 h-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">Avg. Resolution Time</span>
                  </div>
                  <p className="text-lg font-semibold text-orange-600">{complaintDetails?.sectorProgress?.averageResolutionTime || 'Unknown'}</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <User className="w-4 h-4 text-red-600" />
                    <span className="text-sm font-medium text-red-900">Officer Workload</span>
                  </div>
                  <p className="text-lg font-semibold text-red-600">{complaintDetails?.sectorProgress?.officerWorkload || 0} complaints</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-xl p-6 max-w-md w-full mx-4"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-red-100 rounded-lg">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Delete Complaint</h3>
              </div>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete this complaint? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteComplaint}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ComplaintTracking;

