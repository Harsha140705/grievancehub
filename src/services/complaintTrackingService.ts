import { doc, updateDoc, getDoc, collection, query, where, getDocs, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Complaint } from '../types';

export interface TrackingStatus {
  id: string;
  complaintId: string;
  status: 'submitted' | 'assigned' | 'in-progress' | 'under-review' | 'resolved' | 'closed';
  stage: string;
  progress: number; // 0-100
  description: string;
  timestamp: Date;
  officerId?: string;
  officerName?: string;
  estimatedCompletion?: Date;
  nextUpdate?: Date;
  actions: TrackingAction[];
}

export interface TrackingAction {
  id: string;
  action: string;
  description: string;
  timestamp: Date;
  officerId?: string;
  officerName?: string;
  attachments?: string[];
}

export interface ComplaintDetails extends Complaint {
  trackingHistory: TrackingStatus[];
  currentStatus: TrackingStatus;
  canDelete: boolean;
  timeSinceSubmission: string;
  sectorProgress: SectorProgress;
}

export interface SectorProgress {
  sector: string;
  totalComplaints: number;
  resolvedThisMonth: number;
  averageResolutionTime: string;
  officerWorkload: number;
  sectorEfficiency: number; // 0-100
}

class ComplaintTrackingService {
  // Get complaint details by ID
  async getComplaintDetails(complaintId: string): Promise<ComplaintDetails | null> {
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      
      if (!complaintSnap.exists()) {
        return null;
      }

      const complaint = complaintSnap.data() as Complaint;
      const trackingHistory = await this.getTrackingHistory(complaintId);
      const currentStatus = trackingHistory[trackingHistory.length - 1] || this.getDefaultStatus(complaintId);
      const canDelete = this.canDeleteComplaint(complaint.createdAt);
      const timeSinceSubmission = this.getTimeSinceSubmission(complaint.createdAt);
      const sectorProgress = await this.getSectorProgress(complaint.category);

      return {
        ...complaint,
        trackingHistory,
        currentStatus,
        canDelete,
        timeSinceSubmission,
        sectorProgress
      };
    } catch (error) {
      console.error('Error getting complaint details:', error);
      return null;
    }
  }

  // Get tracking history for a complaint
  async getTrackingHistory(complaintId: string): Promise<TrackingStatus[]> {
    try {
      const trackingRef = collection(db, 'tracking');
      const q = query(trackingRef, where('complaintId', '==', complaintId));
      const querySnapshot = await getDocs(q);
      
      const trackingHistory: TrackingStatus[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        trackingHistory.push({
          ...data,
          timestamp: data.timestamp.toDate(),
          estimatedCompletion: data.estimatedCompletion?.toDate(),
          nextUpdate: data.nextUpdate?.toDate(),
          actions: data.actions || []
        } as TrackingStatus);
      });

      return trackingHistory.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('Error getting tracking history:', error);
      return [];
    }
  }

  // Update complaint status
  async updateComplaintStatus(
    complaintId: string,
    status: TrackingStatus['status'],
    description: string,
    officerId?: string,
    officerName?: string
  ): Promise<void> {
    try {
      const trackingRef = collection(db, 'tracking');
      const newTracking: TrackingStatus = {
        id: `track_${Date.now()}`,
        complaintId,
        status,
        stage: this.getStageFromStatus(status),
        progress: this.getProgressFromStatus(status),
        description,
        timestamp: new Date(),
        estimatedCompletion: this.getEstimatedCompletion(status),
        nextUpdate: this.getNextUpdateTime(status),
        actions: []
      };

      // Only add officerId and officerName if they are provided
      if (officerId) {
        newTracking.officerId = officerId;
      }
      if (officerName) {
        newTracking.officerName = officerName;
      }

      // Add to tracking collection
      await addDoc(trackingRef, newTracking);

      // Update complaint status
      const complaintRef = doc(db, 'complaints', complaintId);
      await updateDoc(complaintRef, {
        status,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating complaint status:', error);
      throw error;
    }
  }

  // Add tracking action
  async addTrackingAction(
    complaintId: string,
    action: string,
    description: string,
    officerId?: string,
    officerName?: string,
    attachments?: string[]
  ): Promise<void> {
    try {
      const trackingRef = collection(db, 'tracking');
      const q = query(trackingRef, where('complaintId', '==', complaintId));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const latestTracking = querySnapshot.docs[querySnapshot.docs.length - 1];
        const trackingData = latestTracking.data() as TrackingStatus;
        
        const newAction: TrackingAction = {
          id: `action_${Date.now()}`,
          action,
          description,
          timestamp: new Date(),
          attachments
        };

        // Only add officerId and officerName if they are provided
        if (officerId) {
          newAction.officerId = officerId;
        }
        if (officerName) {
          newAction.officerName = officerName;
        }

        const updatedActions = [...(trackingData.actions || []), newAction];
        
        await updateDoc(doc(trackingRef, latestTracking.id), {
          actions: updatedActions
        });
      }
    } catch (error) {
      console.error('Error adding tracking action:', error);
      throw error;
    }
  }

  // Delete complaint (only after 2 hours)
  async deleteComplaint(complaintId: string, userId: string): Promise<boolean> {
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      
      if (!complaintSnap.exists()) {
        throw new Error('Complaint not found');
      }

      const complaint = complaintSnap.data() as Complaint;
      
      // Check if user owns the complaint
      if (complaint.userId !== userId) {
        throw new Error('You can only delete your own complaints');
      }

      // Check if 2 hours have passed
      if (!this.canDeleteComplaint(complaint.createdAt)) {
        throw new Error('Complaints can only be deleted after 2 hours of submission');
      }

      // Delete complaint and tracking history
      await deleteDoc(complaintRef);
      
      // Delete tracking history
      const trackingRef = collection(db, 'tracking');
      const q = query(trackingRef, where('complaintId', '==', complaintId));
      const querySnapshot = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);

      return true;
    } catch (error) {
      console.error('Error deleting complaint:', error);
      throw error;
    }
  }

  // Get sector progress
  async getSectorProgress(sector: string): Promise<SectorProgress> {
    try {
      const complaintsRef = collection(db, 'complaints');
      const q = query(complaintsRef, where('category', '==', sector));
      const querySnapshot = await getDocs(q);
      
      const complaints = querySnapshot.docs.map(doc => doc.data() as Complaint);
      const totalComplaints = complaints.length;
      const resolvedThisMonth = complaints.filter(c => 
        c.status === 'resolved' && 
        c.updatedAt && 
        new Date(c.updatedAt).getMonth() === new Date().getMonth()
      ).length;

      const averageResolutionTime = this.calculateAverageResolutionTime(complaints);
      const officerWorkload = this.calculateOfficerWorkload(sector);
      const sectorEfficiency = this.calculateSectorEfficiency(complaints);

      return {
        sector,
        totalComplaints,
        resolvedThisMonth,
        averageResolutionTime,
        officerWorkload,
        sectorEfficiency
      };
    } catch (error) {
      console.error('Error getting sector progress:', error);
      return {
        sector,
        totalComplaints: 0,
        resolvedThisMonth: 0,
        averageResolutionTime: 'N/A',
        officerWorkload: 0,
        sectorEfficiency: 0
      };
    }
  }

  // Helper methods
  private getDefaultStatus(complaintId: string): TrackingStatus {
    return {
      id: 'default',
      complaintId,
      status: 'submitted',
      stage: 'Complaint Received',
      progress: 10,
      description: 'Your complaint has been successfully submitted and is under review.',
      timestamp: new Date(),
      estimatedCompletion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      actions: []
    };
  }

  private getStageFromStatus(status: string): string {
    const stages = {
      'submitted': 'Complaint Received',
      'assigned': 'Assigned to Officer',
      'in-progress': 'Work in Progress',
      'under-review': 'Under Review',
      'resolved': 'Issue Resolved',
      'closed': 'Case Closed'
    };
    return stages[status as keyof typeof stages] || 'Unknown Stage';
  }

  private getProgressFromStatus(status: string): number {
    const progress = {
      'submitted': 10,
      'assigned': 25,
      'in-progress': 50,
      'under-review': 75,
      'resolved': 90,
      'closed': 100
    };
    return progress[status as keyof typeof progress] || 0;
  }

  private getEstimatedCompletion(status: string): Date {
    const now = new Date();
    const daysToAdd = {
      'submitted': 7,
      'assigned': 6,
      'in-progress': 4,
      'under-review': 2,
      'resolved': 1,
      'closed': 0
    };
    const days = daysToAdd[status as keyof typeof daysToAdd] || 7;
    return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  }

  private getNextUpdateTime(status: string): Date {
    const now = new Date();
    const hoursToAdd = {
      'submitted': 24,
      'assigned': 12,
      'in-progress': 6,
      'under-review': 4,
      'resolved': 2,
      'closed': 1
    };
    const hours = hoursToAdd[status as keyof typeof hoursToAdd] || 24;
    return new Date(now.getTime() + hours * 60 * 60 * 1000);
  }

  private canDeleteComplaint(createdAt: any): boolean {
    const createdTime = createdAt instanceof Date ? createdAt : createdAt.toDate();
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    return createdTime < twoHoursAgo;
  }

  private getTimeSinceSubmission(createdAt: any): string {
    const createdTime = createdAt instanceof Date ? createdAt : createdAt.toDate();
    const now = new Date();
    const diffMs = now.getTime() - createdTime.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
    }
  }

  private calculateAverageResolutionTime(complaints: Complaint[]): string {
    const resolvedComplaints = complaints.filter(c => c.status === 'resolved' && c.updatedAt);
    if (resolvedComplaints.length === 0) return 'N/A';

    const totalTime = resolvedComplaints.reduce((sum, complaint) => {
      const created = complaint.createdAt instanceof Date ? complaint.createdAt : complaint.createdAt.toDate();
      const updated = complaint.updatedAt instanceof Date ? complaint.updatedAt : complaint.updatedAt.toDate();
      return sum + (updated.getTime() - created.getTime());
    }, 0);

    const avgTimeMs = totalTime / resolvedComplaints.length;
    const avgDays = Math.floor(avgTimeMs / (1000 * 60 * 60 * 24));
    
    if (avgDays > 0) {
      return `${avgDays} day${avgDays > 1 ? 's' : ''}`;
    } else {
      const avgHours = Math.floor(avgTimeMs / (1000 * 60 * 60));
      return `${avgHours} hour${avgHours > 1 ? 's' : ''}`;
    }
  }

  private calculateOfficerWorkload(sector: string): number {
    // Simulate officer workload based on sector
    const baseWorkload = {
      'food': 15,
      'education': 12,
      'roads': 20,
      'electricity': 18
    };
    return baseWorkload[sector as keyof typeof baseWorkload] || 10;
  }

  private calculateSectorEfficiency(complaints: Complaint[]): number {
    if (complaints.length === 0) return 0;
    
    const resolvedComplaints = complaints.filter(c => c.status === 'resolved').length;
    const efficiency = (resolvedComplaints / complaints.length) * 100;
    
    // Add time factor
    const avgResolutionTime = this.calculateAverageResolutionTime(complaints);
    const timeBonus = avgResolutionTime === 'N/A' ? 0 : 10;
    
    return Math.min(100, efficiency + timeBonus);
  }
}

export const complaintTrackingService = new ComplaintTrackingService();
