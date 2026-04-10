import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  MessageSquare, 
  BarChart3, 
  FileText, 
  Users, 
  Settings,
  Zap,
  Bell,
  CheckCircle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface QuickActionProps {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  onClick: () => void;
  delay?: number;
}

const QuickAction: React.FC<QuickActionProps> = ({ 
  title, 
  description, 
  icon: Icon, 
  color, 
  onClick, 
  delay = 0 
}) => {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay }}
      whileHover={{ scale: 1.05, y: -5 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="w-full p-6 bg-white rounded-2xl border border-gray-100 hover:shadow-lg transition-all duration-300 text-left group"
    >
      <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-200`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </motion.button>
  );
};

const QuickActions: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const citizenActions = [
    {
      title: 'Submit New Complaint',
      description: 'Report issues with government services',
      icon: Plus,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      onClick: () => navigate('/complaint')
    },
    {
      title: 'Track Complaints',
      description: 'Monitor status of your submissions',
      icon: MessageSquare,
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      onClick: () => navigate('/complaints')
    },
    {
      title: 'View Analytics',
      description: 'See trends and insights',
      icon: BarChart3,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      onClick: () => navigate('/analytics')
    },
    {
      title: 'Chat Support',
      description: 'Get help from our AI assistant',
      icon: Zap,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600',
      onClick: () => navigate('/chat')
    }
  ];

  const officerActions = [
    {
      title: 'Assigned Cases',
      description: 'Review and manage your cases',
      icon: FileText,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      onClick: () => navigate('/complaints')
    },
    {
      title: 'Update Status',
      description: 'Process and resolve complaints',
      icon: CheckCircle,
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      onClick: () => navigate('/manage')
    },
    {
      title: 'Performance',
      description: 'View your KPIs and metrics',
      icon: BarChart3,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      onClick: () => navigate('/performance')
    },
    {
      title: 'Notifications',
      description: 'Check alerts and updates',
      icon: Bell,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600',
      onClick: () => navigate('/notifications')
    }
  ];

  const adminActions = [
    {
      title: 'System Overview',
      description: 'Monitor all complaints and officers',
      icon: BarChart3,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      onClick: () => navigate('/admin')
    },
    {
      title: 'Officer Management',
      description: 'Manage government officers',
      icon: Users,
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      onClick: () => navigate('/admin/officers')
    },
    {
      title: 'System Settings',
      description: 'Configure system parameters',
      icon: Settings,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      onClick: () => navigate('/admin/settings')
    },
    {
      title: 'Reports',
      description: 'Generate detailed reports',
      icon: FileText,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600',
      onClick: () => navigate('/admin/reports')
    }
  ];

  const getActionsForRole = () => {
    switch (currentUser?.role) {
      case 'officer':
        return officerActions;
      case 'admin':
        return adminActions;
      default:
        return citizenActions;
    }
  };

  const actions = getActionsForRole();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="space-y-6"
    >
      <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {actions.map((action, index) => (
          <QuickAction
            key={action.title}
            {...action}
            delay={index * 0.1}
          />
        ))}
      </div>
    </motion.div>
  );
};

export default QuickActions;