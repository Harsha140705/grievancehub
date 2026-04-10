import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  User, 
  Calendar,
  TrendingUp,
  FileText,
  ArrowUp,
  Timer,
  History,
  MapPin
} from 'lucide-react';
import { escalationService, EscalationHistory } from '../../services/escalationService';
import { Complaint } from '../../types';
import toast from 'react-hot-toast';

interface EscalationTrackingProps {
  complaint: Complaint;
}

const EscalationTracking: React.FC<EscalationTrackingProps> = ({ complaint }) => {
  const [escalationHistory, setEscalationHistory] = useState<EscalationHistory[]>([]);
  const [timeRemaining, setTimeRemaining] = useState<{ minutes: number; seconds: number }>({ minutes: 0, seconds: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEscalationData = async () => {
      try {
        const history = await escalationService.getEscalationHistory(complaint.id);
        setEscalationHistory(history);
      } catch (error) {
        console.error('Error loading escalation history:', error);
      } finally {
        setLoading(false);
      }
    };

    if (complaint.category === 'food') {
      loadEscalationData();
    }
  }, [complaint.id, complaint.category]);

  // Update time remaining every second
  useEffect(() => {
    if (complaint.escalationData?.deadline) {
      const interval = setInterval(() => {
        const deadline = complaint.escalationData.deadline.toDate();
        const remaining = escalationService.getTimeRemaining(deadline);
        setTimeRemaining(remaining);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [complaint.escalationData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'text-blue-600 bg-blue-50';
      case 'in-progress': return 'text-yellow-600 bg-yellow-50';
      case 'completed': return 'text-green-600 bg-green-50';
      case 'escalated': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'assigned': return <Clock className="w-4 h-4" />;
      case 'in-progress': return <TrendingUp className="w-4 h-4" />;
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'escalated': return <ArrowUp className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getLevelColor = (level: number) => {
    switch (level) {
      case 1: return 'bg-blue-100 text-blue-800';
      case 2: return 'bg-yellow-100 text-yellow-800';
      case 3: return 'bg-orange-100 text-orange-800';
      case 4: return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (complaint.category !== 'food') {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="text-center text-gray-500">
          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>Escalation tracking is only available for food department complaints</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            <div className="h-3 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          Escalation Tracking
        </h2>
        <div className="flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium text-blue-600">
            Food Department
          </span>
        </div>
      </div>

      {/* Current Status */}
      <div className="mb-6">
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h3 className="font-medium text-gray-900">Current Status</h3>
            <p className="text-sm text-gray-600 mt-1">
              Level {complaint.escalationData?.level || 1} Officer
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-2">
              <Timer className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-red-600">
                {timeRemaining.minutes}:{timeRemaining.seconds.toString().padStart(2, '0')}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Time Remaining</p>
          </div>
        </div>
      </div>

      {/* Current Officer Info */}
      {complaint.escalationData && (
        <div className="mb-6">
          <h3 className="font-medium text-gray-900 mb-3">Current Officer</h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <User className="w-8 h-8 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-blue-900">
                  {complaint.escalationData.officerName}
                </p>
                <p className="text-sm text-blue-700">
                  {complaint.escalationData.officerEmail}
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(complaint.escalationData.status)}`}>
                    {getStatusIcon(complaint.escalationData.status)}
                    <span className="ml-1">{complaint.escalationData.status}</span>
                  </span>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getLevelColor(complaint.escalationData.level)}`}>
                    Level {complaint.escalationData.level}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Work Progress */}
            <div className="mt-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Current Work Progress</h4>
              <p className="text-sm text-blue-700 bg-white p-3 rounded border">
                {complaint.escalationData.workProgress || 'No progress recorded yet'}
              </p>
            </div>

            {/* Completed Work */}
            {complaint.escalationData.completedWork && complaint.escalationData.completedWork.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-blue-900 mb-2">Completed Tasks</h4>
                <div className="space-y-1">
                  {complaint.escalationData.completedWork.map((work, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <CheckCircle className="w-3 h-3 text-green-500" />
                      <span className="text-sm text-blue-700">{work}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Escalation History */}
      {escalationHistory.length > 0 && (
        <div className="mb-6">
          <h3 className="font-medium text-gray-900 mb-3 flex items-center">
            <History className="w-4 h-4 mr-2" />
            Escalation History
          </h3>
          <div className="space-y-3">
            {escalationHistory.map((history, index) => (
              <motion.div
                key={history.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="border border-gray-200 rounded-lg p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <ArrowUp className="w-4 h-4 text-red-500" />
                      <span className="text-sm font-medium text-gray-900">
                        Escalated from Level {history.fromLevel} to Level {history.toLevel}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      From: {history.fromOfficer} → To: {history.toOfficer}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Reason: {history.reason}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {history.timestamp.toLocaleString()}
                    </p>
                  </div>
                </div>
                
                {/* Previous Work */}
                {history.previousWork && history.previousWork.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <h4 className="text-xs font-medium text-gray-700 mb-2">Previous Work Completed</h4>
                    <div className="space-y-1">
                      {history.previousWork.map((work, workIndex) => (
                        <div key={workIndex} className="flex items-center space-x-2">
                          <CheckCircle className="w-3 h-3 text-green-500" />
                          <span className="text-xs text-gray-600">{work}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Escalation Timeline */}
      <div>
        <h3 className="font-medium text-gray-900 mb-3">Escalation Timeline</h3>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((level) => {
            const isCurrentLevel = complaint.escalationData?.level === level;
            const isCompleted = complaint.escalationData?.level > level;
            const isPending = complaint.escalationData?.level < level;
            
            return (
              <div key={level} className="flex items-center space-x-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  isCompleted 
                    ? 'bg-green-100 text-green-800' 
                    : isCurrentLevel 
                    ? 'bg-blue-100 text-blue-800' 
                    : 'bg-gray-100 text-gray-400'
                }`}>
                  {isCompleted ? <CheckCircle className="w-4 h-4" /> : level}
                </div>
                <div className="flex-1">
                  <p className={`text-sm font-medium ${
                    isCompleted 
                      ? 'text-green-800' 
                      : isCurrentLevel 
                      ? 'text-blue-800' 
                      : 'text-gray-400'
                  }`}>
                    Level {level} Officer
                  </p>
                  <p className="text-xs text-gray-500">
                    {isCompleted 
                      ? 'Completed' 
                      : isCurrentLevel 
                      ? 'Currently Assigned' 
                      : 'Pending'
                    }
                  </p>
                </div>
                {isCurrentLevel && (
                  <div className="text-right">
                    <div className="text-xs text-red-600 font-medium">
                      {timeRemaining.minutes}:{timeRemaining.seconds.toString().padStart(2, '0')}
                    </div>
                    <div className="text-xs text-gray-500">remaining</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EscalationTracking;
