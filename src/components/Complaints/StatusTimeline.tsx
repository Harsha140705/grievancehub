import React from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  UserCheck, 
  MessageSquare,
  Flag,
  Eye
} from 'lucide-react';
import { Complaint } from '../../types';
import { formatDistanceToNow } from 'date-fns';

interface StatusTimelineProps {
  complaint: Complaint;
}

const StatusTimeline: React.FC<StatusTimelineProps> = ({ complaint }) => {
  const getTimelineData = () => {
    const timeline = [
      {
        status: 'submitted',
        title: 'Complaint Submitted',
        description: 'Your complaint has been received and is being processed',
        icon: MessageSquare,
        color: 'blue',
        timestamp: complaint.createdAt,
        completed: true
      },
      {
        status: 'assigned',
        title: 'Assigned to Officer',
        description: complaint.assignedOfficer ? 'Complaint assigned to government officer' : 'Waiting for officer assignment',
        icon: UserCheck,
        color: 'indigo',
        timestamp: complaint.assignedOfficer ? complaint.updatedAt : null,
        completed: !!complaint.assignedOfficer
      },
      {
        status: 'in-progress',
        title: 'Under Investigation',
        description: 'Officer is working on resolving your complaint',
        icon: Eye,
        color: 'orange',
        timestamp: complaint.status === 'in-progress' ? complaint.updatedAt : null,
        completed: ['in-progress', 'under-review', 'resolved'].includes(complaint.status)
      },
      {
        status: 'under-review',
        title: 'Under Review',
        description: 'Solution is being reviewed before final approval',
        icon: AlertTriangle,
        color: 'yellow',
        timestamp: complaint.status === 'under-review' ? complaint.updatedAt : null,
        completed: ['under-review', 'resolved'].includes(complaint.status)
      },
      {
        status: 'resolved',
        title: 'Resolved',
        description: 'Your complaint has been successfully resolved',
        icon: CheckCircle,
        color: 'green',
        timestamp: complaint.resolvedAt,
        completed: complaint.status === 'resolved'
      }
    ];

    return timeline;
  };

  const timeline = getTimelineData();

  const getColorClasses = (color: string, completed: boolean) => {
    if (!completed) {
      return {
        bg: 'bg-gray-100',
        text: 'text-gray-500',
        border: 'border-gray-300'
      };
    }

    const colors = {
      blue: { bg: 'bg-blue-500', text: 'text-blue-600', border: 'border-blue-500' },
      indigo: { bg: 'bg-indigo-500', text: 'text-indigo-600', border: 'border-indigo-500' },
      orange: { bg: 'bg-orange-500', text: 'text-orange-600', border: 'border-orange-500' },
      yellow: { bg: 'bg-yellow-500', text: 'text-yellow-600', border: 'border-yellow-500' },
      green: { bg: 'bg-green-500', text: 'text-green-600', border: 'border-green-500' }
    };

    return colors[color as keyof typeof colors];
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Complaint Progress</h3>
        {complaint.escalationLevel > 0 && (
          <div className="flex items-center space-x-2 px-3 py-1 bg-orange-50 text-orange-700 rounded-full border border-orange-200">
            <Flag className="w-4 h-4" />
            <span className="text-sm font-medium">Escalated {complaint.escalationLevel}x</span>
          </div>
        )}
      </div>

      <div className="relative">
        {timeline.map((item, index) => {
          const Icon = item.icon;
          const colors = getColorClasses(item.color, item.completed);
          const isLast = index === timeline.length - 1;

          return (
            <motion.div
              key={item.status}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="flex items-start space-x-4 pb-8 relative"
            >
              {/* Timeline Line */}
              {!isLast && (
                <div className={`absolute left-6 top-12 w-0.5 h-full ${
                  timeline[index + 1]?.completed ? 'bg-blue-200' : 'bg-gray-200'
                }`} />
              )}

              {/* Icon */}
              <motion.div
                whileHover={{ scale: 1.1 }}
                className={`w-12 h-12 rounded-full ${colors.bg} flex items-center justify-center text-white shadow-sm`}
              >
                <Icon className="w-5 h-5" />
              </motion.div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className={`font-medium ${item.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                    {item.title}
                  </h4>
                  {item.completed && item.timestamp && (
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                    </span>
                  )}
                </div>
                <p className={`text-sm ${item.completed ? 'text-gray-600' : 'text-gray-500'} mb-2`}>
                  {item.description}
                </p>

                {/* Additional Info */}
                {item.status === 'resolved' && item.completed && (
                  <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700 font-medium">
                      🎉 Great news! Your complaint has been resolved successfully.
                    </p>
                    <button className="text-xs text-green-600 underline mt-1 hover:text-green-700">
                      Rate your experience →
                    </button>
                  </div>
                )}

                {item.status === 'in-progress' && item.completed && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700 font-medium">
                      Officer is actively working on your case
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Estimated resolution: 2-3 business days
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-100">
        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <div className="flex items-center space-x-1">
            <ThumbsUp className={`w-4 h-4 ${hasVoted ? 'text-blue-600 fill-current' : ''}`} />
            <span>{complaint.votes.length} votes</span>
          </div>
          <div className="flex items-center space-x-1">
            <MessageSquare className="w-4 h-4" />
            <span>4 messages</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleVote}
            disabled={isVoting}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              hasVoted
                ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {hasVoted ? 'Voted' : 'Vote'}
          </motion.button>
          
          <button className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
            Chat
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComplaintCard;