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
  Timer
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useComplaints } from '../../hooks/useComplaints';
import { escalationService, EscalationLevel } from '../../services/escalationService';
import toast from 'react-hot-toast';

const OfficerDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { complaints } = useComplaints();
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [workProgress, setWorkProgress] = useState('');
  const [completedWork, setCompletedWork] = useState<string[]>([]);
  const [timeRemaining, setTimeRemaining] = useState<{ minutes: number; seconds: number }>({ minutes: 0, seconds: 0 });

  // Filter complaints assigned to current officer
  const assignedComplaints = complaints.filter(
    complaint => {
      // Check if complaint is assigned to current officer by email or ID
      const isAssigned = complaint.assignedOfficer === currentUser?.id || 
                        complaint.escalationData?.officerEmail === currentUser?.email;
      
      // Debug logging
      console.log('Checking complaint:', {
        complaintId: complaint.id,
        assignedOfficer: complaint.assignedOfficer,
        escalationOfficerEmail: complaint.escalationData?.officerEmail,
        currentUserEmail: currentUser?.email,
        currentUserId: currentUser?.id,
        isAssigned,
        category: complaint.category
      });
      
      return isAssigned && complaint.category === 'food';
    }
  );

  // Update time remaining every second
  useEffect(() => {
    if (selectedComplaint?.escalationData?.deadline) {
      const interval = setInterval(() => {
        const deadline = selectedComplaint.escalationData.deadline.toDate();
        const remaining = escalationService.getTimeRemaining(deadline);
        setTimeRemaining(remaining);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [selectedComplaint]);

  const handleUpdateProgress = async () => {
    if (!selectedComplaint || !workProgress.trim()) {
      toast.error('Please enter work progress');
      return;
    }

    try {
      await escalationService.updateWorkProgress(
        selectedComplaint.id,
        currentUser!.email, // Use email instead of ID
        workProgress,
        completedWork
      );

      // Update local state
      setSelectedComplaint(prev => ({
        ...prev,
        escalationData: {
          ...prev.escalationData,
          workProgress,
          completedWork,
          status: 'in-progress'
        }
      }));

      setWorkProgress('');
      toast.success('Work progress updated');
    } catch (error) {
      console.error('Error updating progress:', error);
      toast.error('Failed to update progress');
    }
  };

  const handleMarkCompleted = async () => {
    if (!selectedComplaint) return;

    try {
      await escalationService.markAsCompleted(selectedComplaint.id, currentUser!.email); // Use email instead of ID
      
      // Update local state
      setSelectedComplaint(prev => ({
        ...prev,
        status: 'resolved',
        escalationData: {
          ...prev.escalationData,
          status: 'completed',
          workProgress: 'Complaint resolved successfully'
        }
      }));

      toast.success('Complaint marked as completed');
    } catch (error) {
      console.error('Error marking as completed:', error);
      toast.error('Failed to mark as completed');
    }
  };

  const addCompletedWork = (work: string) => {
    if (work.trim() && !completedWork.includes(work.trim())) {
      setCompletedWork(prev => [...prev, work.trim()]);
    }
  };

  const removeCompletedWork = (index: number) => {
    setCompletedWork(prev => prev.filter((_, i) => i !== index));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'text-blue-600';
      case 'in-progress': return 'text-yellow-600';
      case 'completed': return 'text-green-600';
      case 'escalated': return 'text-red-600';
      default: return 'text-gray-600';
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

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Food Department Dashboard
        </h1>
        <p className="text-gray-600">
          Welcome, {currentUser?.name} - Level {selectedComplaint?.escalationData?.level || 1} Officer
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Debug: {currentUser?.email} | Assigned Complaints: {assignedComplaints.length}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assigned Complaints List */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Assigned Complaints ({assignedComplaints.length})
            </h2>
            
            <div className="space-y-3">
              {assignedComplaints.map((complaint) => (
                <motion.div
                  key={complaint.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedComplaint(complaint)}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedComplaint?.id === complaint.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 truncate">
                        {complaint.title}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        ID: {complaint.id}
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        {getStatusIcon(complaint.escalationData?.status || 'assigned')}
                        <span className={`text-sm font-medium ${getStatusColor(complaint.escalationData?.status || 'assigned')}`}>
                          {complaint.escalationData?.status || 'assigned'}
                        </span>
                      </div>
                    </div>
                    {complaint.escalationData?.level && (
                      <div className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                        Level {complaint.escalationData.level}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {assignedComplaints.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No complaints assigned yet</p>
                <p className="text-xs text-gray-400 mt-2">
                  Check console for debugging info
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Complaint Details and Work Management */}
        <div className="lg:col-span-2">
          {selectedComplaint ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {selectedComplaint.title}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    Complaint ID: {selectedComplaint.id}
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

              {/* Complaint Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">Complaint Details</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Category:</span> {selectedComplaint.category}</p>
                    <p><span className="font-medium">Sub-category:</span> {selectedComplaint.subCategory}</p>
                    <p><span className="font-medium">Severity:</span> {selectedComplaint.severity}</p>
                    <p><span className="font-medium">Priority:</span> {selectedComplaint.priority}</p>
                    <p><span className="font-medium">Status:</span> {selectedComplaint.status}</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">Escalation Info</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Level:</span> {selectedComplaint.escalationData?.level}</p>
                    <p><span className="font-medium">Assigned:</span> {selectedComplaint.escalationData?.assignedAt?.toDate().toLocaleString()}</p>
                    <p><span className="font-medium">Deadline:</span> {selectedComplaint.escalationData?.deadline?.toDate().toLocaleString()}</p>
                    <p><span className="font-medium">Current Status:</span> {selectedComplaint.escalationData?.status}</p>
                  </div>
                </div>
              </div>

              {/* Current Work Progress */}
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Current Work Progress</h3>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  {selectedComplaint.escalationData?.workProgress || 'No progress recorded yet'}
                </p>
              </div>

              {/* Work Management */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Update Work Progress</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Work Progress
                  </label>
                  <textarea
                    value={workProgress}
                    onChange={(e) => setWorkProgress(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Describe what work you have completed..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Completed Tasks
                  </label>
                  <div className="space-y-2">
                    {completedWork.map((work, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-sm">{work}</span>
                        <button
                          onClick={() => removeCompletedWork(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Add completed task..."
                        className="flex-1 px-3 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            addCompletedWork(e.currentTarget.value);
                            e.currentTarget.value = '';
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          const input = document.querySelector('input[placeholder="Add completed task..."]') as HTMLInputElement;
                          if (input) {
                            addCompletedWork(input.value);
                            input.value = '';
                          }
                        }}
                        className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handleUpdateProgress}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Update Progress
                  </button>
                  <button
                    onClick={handleMarkCompleted}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Mark as Completed
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Select a Complaint
              </h3>
              <p className="text-gray-600">
                Choose a complaint from the list to view details and manage work progress
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OfficerDashboard;
