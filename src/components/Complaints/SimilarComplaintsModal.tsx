import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Vote, MapPin, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { DuplicateCheckResult } from '../../services/geminiService';
import toast from 'react-hot-toast';

interface SimilarComplaintsModalProps {
  isOpen: boolean;
  onClose: () => void;
  duplicateResult: DuplicateCheckResult;
  onVoteForComplaint: (complaintId: string) => void;
}

const SimilarComplaintsModal: React.FC<SimilarComplaintsModalProps> = ({
  isOpen,
  onClose,
  duplicateResult,
  onVoteForComplaint
}) => {
  const handleVote = (complaintId: string) => {
    onVoteForComplaint(complaintId);
    toast.success('Vote added successfully!');
    onClose();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'text-blue-600';
      case 'assigned': return 'text-yellow-600';
      case 'in-progress': return 'text-orange-600';
      case 'resolved': return 'text-green-600';
      case 'closed': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'submitted': return <AlertTriangle className="w-4 h-4" />;
      case 'assigned': return <Calendar className="w-4 h-4" />;
      case 'in-progress': return <AlertTriangle className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'closed': return <X className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Similar Complaints Found
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {duplicateResult.similarComplaints.length} similar complaints in your area
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-orange-800 mb-1">
                      Recommendation
                    </h3>
                    <p className="text-sm text-orange-700">
                      {duplicateResult.recommendation}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {duplicateResult.similarComplaints.map((complaint, index) => (
                  <motion.div
                    key={complaint.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-2">
                          {complaint.title}
                        </h4>
                        
                        <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-4 h-4" />
                            <span>{complaint.location}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            {getStatusIcon(complaint.status)}
                            <span className={getStatusColor(complaint.status)}>
                              {complaint.status}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-4 h-4" />
                            <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            <span className="text-sm text-gray-600">
                              {Math.round(complaint.similarity * 100)}% similarity
                            </span>
                          </div>
                          
                          <button
                            onClick={() => handleVote(complaint.id)}
                            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            <Vote className="w-4 h-4" />
                            <span className="text-sm font-medium">Vote for this complaint</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Footer */}
              <div className="mt-6 pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600">
                    Voting helps prioritize similar issues and reduces duplicate complaints.
                  </p>
                  <button
                    onClick={onClose}
                    className="px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Continue with my complaint
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SimilarComplaintsModal;
