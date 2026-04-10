import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  MapPin,
  Calendar,
  FileText,
  ArrowLeft,
  Download,
  Filter,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useComplaints } from '../../hooks/useComplaints';
import toast from 'react-hot-toast';

interface AnalyticsData {
  totalComplaints: number;
  resolvedComplaints: number;
  pendingComplaints: number;
  averageResolutionTime: string;
  topCategories: Array<{ category: string; count: number; percentage: number }>;
  monthlyTrends: Array<{ month: string; submitted: number; resolved: number }>;
  sectorPerformance: Array<{ sector: string; efficiency: number; avgTime: string }>;
  recentActivity: Array<{ action: string; timestamp: string; details: string }>;
}

const Analytics: React.FC = React.memo(() => {
  const { currentUser } = useAuth();
  const { complaints, loading } = useComplaints();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [isCalculating, setIsCalculating] = useState(false);

  // Helper function to safely convert any date format to Date object
  const safeToDate = (dateValue: any): Date => {
    if (!dateValue) return new Date();
    
    try {
      if (typeof dateValue === 'object' && dateValue.toDate) {
        // Firestore Timestamp
        return dateValue.toDate();
      } else if (dateValue instanceof Date) {
        // JavaScript Date object
        return dateValue;
      } else {
        // String or number timestamp
        return new Date(dateValue);
      }
    } catch (error) {
      console.warn('Error converting date:', dateValue, error);
      return new Date();
    }
  };

  useEffect(() => {
    if (complaints && complaints.length > 0) {
      calculateAnalytics();
    } else if (!loading) {
      // If no complaints and not loading, set empty analytics data
      setAnalyticsData({
        totalComplaints: 0,
        resolvedComplaints: 0,
        pendingComplaints: 0,
        averageResolutionTime: '0 days',
        topCategories: [],
        monthlyTrends: [],
        sectorPerformance: [],
        recentActivity: []
      });
    }
  }, [complaints, selectedPeriod, loading]);

  const calculateAnalytics = useCallback(() => {
    setIsCalculating(true);
    
    try {
      const now = new Date();
      const periodDays = selectedPeriod === '7d' ? 7 : selectedPeriod === '30d' ? 30 : 365;
      const periodStart = new Date(now.getTime() - (periodDays * 24 * 60 * 60 * 1000));

      // Filter complaints by period
      const periodComplaints = complaints.filter(complaint => {
        if (!complaint.createdAt) return false;
        const createdAt = safeToDate(complaint.createdAt);
        return createdAt >= periodStart;
      });

      // Calculate basic metrics
      const totalComplaints = periodComplaints.length;
      const resolvedComplaints = periodComplaints.filter(c => c.status === 'resolved').length;
      const pendingComplaints = totalComplaints - resolvedComplaints;

      // Calculate average resolution time
      const resolvedComplaintsWithTime = periodComplaints.filter(c => 
        c.status === 'resolved' && c.updatedAt && c.createdAt
      );
      
             let totalResolutionTime = 0;
       resolvedComplaintsWithTime.forEach(complaint => {
         const created = safeToDate(complaint.createdAt);
         const updated = safeToDate(complaint.updatedAt);
         totalResolutionTime += updated.getTime() - created.getTime();
       });

      const averageResolutionTime = resolvedComplaintsWithTime.length > 0 
        ? Math.round(totalResolutionTime / resolvedComplaintsWithTime.length / (1000 * 60 * 60 * 24))
        : 0;

      // Calculate top categories
      const categoryCounts: Record<string, number> = {};
      periodComplaints.forEach(complaint => {
        categoryCounts[complaint.category] = (categoryCounts[complaint.category] || 0) + 1;
      });

      const topCategories = Object.entries(categoryCounts)
        .map(([category, count]) => ({
          category,
          count,
          percentage: Math.round((count / totalComplaints) * 100)
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Calculate monthly trends (last 6 months)
      const monthlyTrends = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        
                 const monthComplaints = periodComplaints.filter(complaint => {
           const created = safeToDate(complaint.createdAt);
           return created >= monthStart && created <= monthEnd;
         });

        const monthResolved = monthComplaints.filter(c => c.status === 'resolved').length;

        monthlyTrends.push({
          month: monthStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          submitted: monthComplaints.length,
          resolved: monthResolved
        });
      }

      // Calculate sector performance
      const sectorData: Record<string, { total: number; resolved: number; totalTime: number }> = {};
      periodComplaints.forEach(complaint => {
        if (!sectorData[complaint.category]) {
          sectorData[complaint.category] = { total: 0, resolved: 0, totalTime: 0 };
        }
        sectorData[complaint.category].total++;
        
                 if (complaint.status === 'resolved') {
           sectorData[complaint.category].resolved++;
           if (complaint.updatedAt && complaint.createdAt) {
             const created = safeToDate(complaint.createdAt);
             const updated = safeToDate(complaint.updatedAt);
             sectorData[complaint.category].totalTime += updated.getTime() - created.getTime();
           }
         }
      });

      const sectorPerformance = Object.entries(sectorData).map(([sector, data]) => ({
        sector,
        efficiency: Math.round((data.resolved / data.total) * 100),
        avgTime: data.resolved > 0 
          ? Math.round(data.totalTime / data.resolved / (1000 * 60 * 60 * 24))
          : 0
      }));

             // Generate recent activity
       const recentActivity = periodComplaints
         .sort((a, b) => {
           const aUpdated = safeToDate(a.updatedAt);
           const bUpdated = safeToDate(b.updatedAt);
           return bUpdated.getTime() - aUpdated.getTime();
         })
         .slice(0, 10)
         .map(complaint => {
           const updated = safeToDate(complaint.updatedAt);
           return {
             action: `Complaint ${complaint.status}`,
             timestamp: updated.toLocaleDateString(),
             details: `${complaint.title} (${complaint.category})`
           };
         });

      setAnalyticsData({
        totalComplaints,
        resolvedComplaints,
        pendingComplaints,
        averageResolutionTime: `${averageResolutionTime} days`,
        topCategories,
        monthlyTrends,
        sectorPerformance,
        recentActivity
      });

    } catch (error) {
      console.error('Error calculating analytics:', error);
      toast.error('Error calculating analytics');
    } finally {
      setIsCalculating(false);
    }
  }, [complaints, selectedPeriod, safeToDate]);

  const getMetricCard = (title: string, value: string | number, icon: React.ElementType, color: string, trend?: { value: number; isPositive: boolean }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          {React.createElement(icon, { className: "w-6 h-6 text-white" })}
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 text-sm ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {trend.isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{Math.abs(trend.value)}%</span>
          </div>
        )}
      </div>
      <h3 className="text-2xl font-bold text-gray-900 mb-1">{value}</h3>
      <p className="text-gray-600 text-sm">{title}</p>
    </motion.div>
  );

  const getChartCard = (title: string, children: React.ReactNode) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      {children}
    </motion.div>
  );

  if (loading || isCalculating) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Comprehensive insights and performance metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="1y">Last year</option>
          </select>
          <button
            onClick={calculateAnalytics}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {analyticsData && (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
            {getMetricCard(
              'Total Complaints',
              analyticsData.totalComplaints,
              FileText,
              'bg-gradient-to-br from-blue-500 to-blue-600'
            )}
            {getMetricCard(
              'Resolved',
              analyticsData.resolvedComplaints,
              CheckCircle,
              'bg-gradient-to-br from-green-500 to-green-600'
            )}
            {getMetricCard(
              'Pending',
              analyticsData.pendingComplaints,
              AlertTriangle,
              'bg-gradient-to-br from-orange-500 to-orange-600'
            )}
            {getMetricCard(
              'Avg. Resolution Time',
              analyticsData.averageResolutionTime,
              Clock,
              'bg-gradient-to-br from-purple-500 to-purple-600'
            )}
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8">
            {/* Top Categories */}
            {getChartCard('Top Complaint Categories', (
              <div className="space-y-4">
                {analyticsData.topCategories.map((category, index) => (
                  <div key={category.category} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-sm">{index + 1}</span>
                      </div>
                      <span className="font-medium text-gray-900">{category.category}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${category.percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 w-12 text-right">{category.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {/* Monthly Trends */}
            {getChartCard('Monthly Trends', (
              <div className="space-y-4">
                {analyticsData.monthlyTrends.map((trend) => (
                  <div key={trend.month} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-900">{trend.month}</span>
                    <div className="flex items-center space-x-4">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Submitted</p>
                        <p className="font-semibold text-blue-600">{trend.submitted}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Resolved</p>
                        <p className="font-semibold text-green-600">{trend.resolved}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Sector Performance */}
          {getChartCard('Sector Performance', (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Sector</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-900">Efficiency</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-900">Avg. Resolution Time</th>
                  </tr>
                </thead>
                <tbody>
                  {analyticsData.sectorPerformance.map((sector) => (
                    <tr key={sector.sector} className="border-b border-gray-100">
                      <td className="py-3 px-4 font-medium text-gray-900">{sector.sector}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          sector.efficiency >= 80 ? 'bg-green-100 text-green-800' :
                          sector.efficiency >= 60 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {sector.efficiency}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-gray-600">{sector.avgTime} days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

          {/* Recent Activity */}
          {getChartCard('Recent Activity', (
            <div className="space-y-3">
              {analyticsData.recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{activity.action}</p>
                    <p className="text-sm text-gray-600">{activity.details}</p>
                  </div>
                  <span className="text-sm text-gray-500">{activity.timestamp}</span>
                </div>
              ))}
            </div>
          ))}
        </>
      )}

      {!analyticsData && complaints.length === 0 && (
        <div className="text-center py-12">
          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Data Available</h3>
          <p className="text-gray-600">Start submitting complaints to see analytics and insights.</p>
        </div>
      )}
    </div>
  );
});

export default Analytics;
