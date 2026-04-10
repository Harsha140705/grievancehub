import React from 'react';
import { motion } from 'framer-motion';
import { Clock, CheckCircle, AlertCircle, ArrowRight, User, Shield } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ActivityItem {
  id: string;
  type: 'complaint_submitted' | 'status_updated' | 'message_received' | 'escalated';
  title: string;
  description: string;
  time: Date;
  user?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: string;
}

const RecentActivity: React.FC = () => {
  const activities: ActivityItem[] = [
    {
      id: '1',
      type: 'complaint_submitted',
      title: 'New Complaint Submitted',
      description: 'Pothole issue reported on MG Road',
      time: new Date(Date.now() - 2 * 60 * 1000),
      user: 'Rajesh Kumar',
      priority: 'high'
    },
    {
      id: '2',
      type: 'status_updated',
      title: 'Status Updated',
      description: 'Food safety complaint marked as resolved',
      time: new Date(Date.now() - 15 * 60 * 1000),
      status: 'resolved'
    },
    {
      id: '3',
      type: 'message_received',
      title: 'New Message',
      description: 'Officer replied to your electricity complaint',
      time: new Date(Date.now() - 30 * 60 * 1000),
      user: 'Electricity Officer'
    },
    {
      id: '4',
      type: 'escalated',
      title: 'Case Escalated',
      description: 'Education complaint escalated to senior officer',
      time: new Date(Date.now() - 45 * 60 * 1000),
      priority: 'high'
    },
    {
      id: '5',
      type: 'complaint_submitted',
      title: 'Duplicate Detected',
      description: 'Similar street light issue found - vote added',
      time: new Date(Date.now() - 60 * 60 * 1000),
      user: 'Priya Sharma'
    }
  ];

  const getIcon = (type: string) => {
    switch (type) {
      case 'complaint_submitted':
        return <User className="w-4 h-4" />;
      case 'status_updated':
        return <CheckCircle className="w-4 h-4" />;
      case 'message_received':
        return <Shield className="w-4 h-4" />;
      case 'escalated':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getIconColor = (type: string, priority?: string) => {
    if (priority === 'high') return 'bg-red-500';
    
    switch (type) {
      case 'complaint_submitted':
        return 'bg-blue-500';
      case 'status_updated':
        return 'bg-green-500';
      case 'message_received':
        return 'bg-purple-500';
      case 'escalated':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        <button className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm font-medium">
          <span>View All</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        {activities.map((activity, index) => (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="flex items-start space-x-4 p-4 hover:bg-gray-50 rounded-xl transition-colors group"
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getIconColor(activity.type, activity.priority)} text-white`}>
              {getIcon(activity.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <h4 className="text-sm font-medium text-gray-900 truncate">
                  {activity.title}
                </h4>
                {activity.priority === 'high' && (
                  <span className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded-full font-medium">
                    High Priority
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 mb-2">{activity.description}</p>
              <div className="flex items-center space-x-4 text-xs text-gray-500">
                <span>{formatDistanceToNow(activity.time, { addSuffix: true })}</span>
                {activity.user && <span>by {activity.user}</span>}
              </div>
            </div>

            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default RecentActivity;