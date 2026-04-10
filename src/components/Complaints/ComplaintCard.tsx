import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  MessageSquare, 
  ThumbsUp, 
  MoreHorizontal,
  Calendar,
  User,
  MapPin,
  Flag
} from 'lucide-react';
import { Complaint, COMPLAINT_CATEGORIES } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../../contexts/AuthContext';
import { useComplaints } from '../../hooks/useComplaints';

interface ComplaintCardProps {
  complaint: Complaint;
  onClick?: () => void;
}

const ComplaintCard: React.FC<ComplaintCardProps> = ({ complaint, onClick }) => {
  const { currentUser } = useAuth();
  const { voteComplaint } = useComplaints();
  const [isVoting, setIsVoting] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'in-progress':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'under-review':
        return <AlertCircle className="w-4 h-4 text-orange-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'in-progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'under-review':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-700';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700';
      case 'low':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const handleVote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser || isVoting) return;

    setIsVoting(true);
    try {
      await voteComplaint(complaint.id);
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setIsVoting(false);
    }
  };

  const hasVoted = currentUser ? (Array.isArray(complaint.votes) ? complaint.votes.includes(currentUser.id) : false) : false;
  const category = COMPLAINT_CATEGORIES[complaint.category as keyof typeof COMPLAINT_CATEGORIES];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3 }}
      onClick={onClick}
      className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-lg transition-all duration-300 cursor-pointer group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start space-x-4 flex-1">
          <div className="text-2xl">{category?.icon}</div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
              {complaint.title}
            </h3>
            <p className="text-sm text-gray-600 mb-2">
              {category?.name} • {complaint.subCategory}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(complaint.status)}`}>
            {getStatusIcon(complaint.status)}
            <span className="ml-1 capitalize">{complaint.status.replace('-', ' ')}</span>
          </span>
          <span className={`px-2 py-1 rounded-lg text-xs font-medium uppercase ${getPriorityColor(complaint.priority)}`}>
            {complaint.priority}
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="text-gray-700 mb-4 line-clamp-2">
        {complaint.description}
      </p>

      {/* Location */}
      {complaint.location && (
        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
          <MapPin className="w-4 h-4" />
          <span>{complaint.location.address}</span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>{formatDistanceToNow(complaint.createdAt, { addSuffix: true })}</span>
          </div>
          
          {complaint.assignedOfficer && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <User className="w-4 h-4" />
              <span>Assigned</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-3">
          {/* Vote Button */}
          {currentUser?.role === 'citizen' && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleVote}
              disabled={isVoting}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-200 ${
                hasVoted
                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <ThumbsUp className={`w-4 h-4 ${hasVoted ? 'fill-current' : ''}`} />
              <span>{Array.isArray(complaint.votes) ? complaint.votes.length : 0}</span>
            </motion.button>
          )}

          {/* Chat Icon */}
          <div className="flex items-center space-x-2 text-gray-500">
            <MessageSquare className="w-4 h-4" />
            <span className="text-sm">4</span>
          </div>

          {/* Menu */}
          <button className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Escalation Indicator */}
      {complaint.escalationLevel > 0 && (
        <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <Flag className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-medium text-orange-700">
              Escalated {complaint.escalationLevel} time(s)
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ComplaintCard;