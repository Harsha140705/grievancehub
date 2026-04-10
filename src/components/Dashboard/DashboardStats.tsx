import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Clock, CheckCircle, AlertTriangle, Users, MessageSquare } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  trend?: string;
  delay?: number;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, trend, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {trend && (
          <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-medium">
            {trend}
          </span>
        )}
      </div>
      <h3 className="text-2xl font-bold text-gray-900 mb-1">{value}</h3>
      <p className="text-gray-600 text-sm">{title}</p>
    </motion.div>
  );
};

const DashboardStats: React.FC = () => {
  const { currentUser } = useAuth();

  const citizenStats = [
    {
      title: 'Total Complaints',
      value: 12,
      icon: MessageSquare,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      trend: '+2 this week'
    },
    {
      title: 'In Progress',
      value: 5,
      icon: Clock,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600'
    },
    {
      title: 'Resolved',
      value: 7,
      icon: CheckCircle,
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      trend: '+3 this month'
    },
    {
      title: 'Average Resolution',
      value: '3.2 days',
      icon: TrendingUp,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600'
    }
  ];

  const officerStats = [
    {
      title: 'Assigned Cases',
      value: 28,
      icon: MessageSquare,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600'
    },
    {
      title: 'Pending Review',
      value: 8,
      icon: Clock,
      color: 'bg-gradient-to-br from-orange-500 to-orange-600'
    },
    {
      title: 'Resolved Today',
      value: 5,
      icon: CheckCircle,
      color: 'bg-gradient-to-br from-green-500 to-green-600'
    },
    {
      title: 'Resolution Rate',
      value: '92%',
      icon: TrendingUp,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      trend: '+5% this week'
    }
  ];

  const adminStats = [
    {
      title: 'Total Complaints',
      value: 1247,
      icon: MessageSquare,
      color: 'bg-gradient-to-br from-blue-500 to-blue-600'
    },
    {
      title: 'Active Officers',
      value: 16,
      icon: Users,
      color: 'bg-gradient-to-br from-green-500 to-green-600'
    },
    {
      title: 'Escalations',
      value: 23,
      icon: AlertTriangle,
      color: 'bg-gradient-to-br from-red-500 to-red-600'
    },
    {
      title: 'Avg Resolution',
      value: '2.8 days',
      icon: TrendingUp,
      color: 'bg-gradient-to-br from-purple-500 to-purple-600',
      trend: '-0.3 days'
    }
  ];

  const getStatsForRole = () => {
    switch (currentUser?.role) {
      case 'officer':
        return officerStats;
      case 'admin':
        return adminStats;
      default:
        return citizenStats;
    }
  };

  const stats = getStatsForRole();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => (
        <StatCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          icon={stat.icon}
          color={stat.color}
          trend={stat.trend}
          delay={index * 0.1}
        />
      ))}
    </div>
  );
};

export default DashboardStats;