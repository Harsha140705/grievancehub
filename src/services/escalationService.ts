import { doc, updateDoc, getDoc, collection, query, where, getDocs, addDoc, Timestamp, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Complaint } from '../types';
import toast from 'react-hot-toast';

export interface EscalationLevel {
  level: number;
  officerId: string;
  officerName: string;
  officerEmail: string;
  assignedAt: Date;
  deadline: Date;
  status: 'assigned' | 'in-progress' | 'completed' | 'escalated';
  workProgress: string;
  completedWork: string[];
}

export interface EscalationHistory {
  id: string;
  complaintId: string;
  fromLevel: number;
  toLevel: number;
  fromOfficer: string;
  toOfficer: string;
  reason: string;
  timestamp: Date;
  previousWork: string[];
}

// Food department officers hierarchy (for testing with 30-60 second deadlines)
const FOOD_OFFICERS = [
  { id: 'foodofficer1', name: 'Dr. Rajesh Kumar', email: 'foodofficer1@gmail.com', level: 1 },
  { id: 'foodofficer2', name: 'Ms. Priya Sharma', email: 'foodofficer2@gmail.com', level: 2 },
  { id: 'foodofficer3', name: 'Mr. Amit Singh', email: 'foodofficer3@gmail.com', level: 3 },
  { id: 'foodofficer4', name: 'Dr. Sunita Verma', email: 'foodofficer4@gmail.com', level: 4 }
];

// Escalation time periods (for testing - 30-60 seconds)
const ESCALATION_TIMES = {
  1: 30, // 30 seconds for level 1
  2: 45, // 45 seconds for level 2
  3: 60, // 60 seconds for level 3
  4: 90  // 90 seconds for level 4
};

class EscalationService {
  private escalationCheckInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Start periodic escalation checks
    this.startPeriodicEscalationChecks();
  }

  /**
   * Start periodic checks for escalation
   */
  private startPeriodicEscalationChecks(): void {
    // Check every 10 seconds for escalations
    this.escalationCheckInterval = setInterval(async () => {
      try {
        await this.checkAllPendingEscalations();
      } catch (error) {
        console.error('Error in periodic escalation check:', error);
      }
    }, 10000); // 10 seconds
  }

  /**
   * Check all pending escalations
   */
  private async checkAllPendingEscalations(): Promise<void> {
    try {
      const q = query(
        collection(db, 'complaints'),
        where('category', '==', 'food'),
        where('status', 'in', ['assigned', 'in-progress'])
      );

      const querySnapshot = await getDocs(q);
      
      for (const doc of querySnapshot.docs) {
        const complaint = doc.data() as Complaint;
        if (complaint.escalationData && complaint.escalationData.deadline) {
          const deadline = complaint.escalationData.deadline.toDate();
          const now = new Date();
          
          if (now >= deadline && complaint.escalationData.status !== 'completed') {
            await this.escalateToNextLevel(doc.id, complaint.escalationData.level);
          }
        }
      }
    } catch (error) {
      console.error('Error checking pending escalations:', error);
    }
  }

  /**
   * Initialize escalation for a new food complaint
   */
  async initializeEscalation(complaintId: string): Promise<void> {
    try {
      const firstOfficer = FOOD_OFFICERS[0];
      const deadline = new Date();
      deadline.setSeconds(deadline.getSeconds() + ESCALATION_TIMES[1]);

      const escalationData: EscalationLevel = {
        level: 1,
        officerId: firstOfficer.id,
        officerName: firstOfficer.name,
        officerEmail: firstOfficer.email,
        assignedAt: new Date(),
        deadline,
        status: 'assigned',
        workProgress: 'Complaint assigned to Food Safety Officer',
        completedWork: []
      };

      // Add escalation data to complaint with server timestamp
      await updateDoc(doc(db, 'complaints', complaintId), {
        escalationLevel: 1,
        assignedOfficer: firstOfficer.email, // Use email instead of ID for better compatibility
        escalationData,
        status: 'assigned',
        updatedAt: serverTimestamp(),
        escalationDeadline: Timestamp.fromDate(deadline)
      });

      toast.success(`Complaint assigned to ${firstOfficer.name}`);
    } catch (error) {
      console.error('Error initializing escalation:', error);
      throw error;
    }
  }

  /**
   * Escalate complaint to next level officer
   */
  async escalateToNextLevel(complaintId: string, currentLevel: number): Promise<void> {
    try {
      const nextLevel = currentLevel + 1;
      const nextOfficer = FOOD_OFFICERS[nextLevel - 1]; // Array is 0-indexed
      
      if (!nextOfficer) {
        // Max level reached
        await updateDoc(doc(db, 'complaints', complaintId), {
          status: 'escalated-to-max',
          updatedAt: serverTimestamp()
        });
        toast.error('Complaint escalated to maximum level');
        return;
      }

      const deadline = new Date();
      deadline.setSeconds(deadline.getSeconds() + ESCALATION_TIMES[nextLevel]);

      const newEscalationData: EscalationLevel = {
        level: nextLevel,
        officerId: nextOfficer.id,
        officerName: nextOfficer.name,
        officerEmail: nextOfficer.email,
        assignedAt: new Date(),
        deadline,
        status: 'assigned',
        workProgress: `Complaint escalated to ${nextOfficer.name}`,
        completedWork: []
      };

      // Get previous work progress
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      const complaint = complaintSnap.data() as Complaint;
      const previousWork = complaint.escalationData?.completedWork || [];

      // Add escalation history
      const escalationHistory: EscalationHistory = {
        id: `esc_${Date.now()}`,
        complaintId,
        fromLevel: currentLevel,
        toLevel: nextLevel,
        fromOfficer: complaint.escalationData?.officerName || 'Unknown',
        toOfficer: nextOfficer.name,
        reason: 'Time limit exceeded',
        timestamp: new Date(),
        previousWork
      };

      await addDoc(collection(db, 'escalationHistory'), escalationHistory);

      // Update complaint with new escalation data
      await updateDoc(doc(db, 'complaints', complaintId), {
        escalationLevel: nextLevel,
        assignedOfficer: nextOfficer.email, // Use email instead of ID for better compatibility
        escalationData: newEscalationData,
        status: 'assigned',
        updatedAt: serverTimestamp(),
        escalationDeadline: Timestamp.fromDate(deadline)
      });

      toast.error(`Complaint escalated to ${nextOfficer.name} (Level ${nextLevel})`);
    } catch (error) {
      console.error('Error escalating complaint:', error);
      throw error;
    }
  }

  /**
   * Update work progress for current officer
   */
  async updateWorkProgress(
    complaintId: string, 
    officerId: string, 
    progress: string, 
    completedWork: string[]
  ): Promise<void> {
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      
      if (!complaintSnap.exists()) {
        throw new Error('Complaint not found');
      }

      const complaint = complaintSnap.data() as Complaint;
      
      // Verify officer is assigned to this complaint (check by email or ID)
      if (complaint.assignedOfficer !== officerId && complaint.escalationData?.officerEmail !== officerId) {
        throw new Error('You are not assigned to this complaint');
      }

      const updatedEscalationData: EscalationLevel = {
        ...complaint.escalationData,
        workProgress: progress,
        completedWork,
        status: 'in-progress'
      };

      await updateDoc(doc(db, 'complaints', complaintId), {
        escalationData: updatedEscalationData,
        updatedAt: serverTimestamp()
      });

      toast.success('Work progress updated');
    } catch (error) {
      console.error('Error updating work progress:', error);
      throw error;
    }
  }

  /**
   * Mark complaint as completed by current officer
   */
  async markAsCompleted(complaintId: string, officerId: string): Promise<void> {
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      
      if (!complaintSnap.exists()) {
        throw new Error('Complaint not found');
      }

      const complaint = complaintSnap.data() as Complaint;
      
      // Verify officer is assigned to this complaint (check by email or ID)
      if (complaint.assignedOfficer !== officerId && complaint.escalationData?.officerEmail !== officerId) {
        throw new Error('You are not assigned to this complaint');
      }

      const updatedEscalationData: EscalationLevel = {
        ...complaint.escalationData,
        status: 'completed',
        workProgress: 'Complaint resolved successfully'
      };

      await updateDoc(doc(db, 'complaints', complaintId), {
        escalationData: updatedEscalationData,
        status: 'resolved',
        resolvedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      toast.success('Complaint marked as resolved');
    } catch (error) {
      console.error('Error marking complaint as completed:', error);
      throw error;
    }
  }

  /**
   * Get escalation history for a complaint
   */
  async getEscalationHistory(complaintId: string): Promise<EscalationHistory[]> {
    try {
      const q = query(
        collection(db, 'escalationHistory'),
        where('complaintId', '==', complaintId)
      );
      
      const querySnapshot = await getDocs(q);
      const history = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate()
      })) as EscalationHistory[];

      return history.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('Error getting escalation history:', error);
      return [];
    }
  }

  /**
   * Get current escalation status
   */
  async getCurrentEscalationStatus(complaintId: string): Promise<EscalationLevel | null> {
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      const complaintSnap = await getDoc(complaintRef);
      
      if (!complaintSnap.exists()) return null;

      const complaint = complaintSnap.data() as Complaint;
      return complaint.escalationData || null;
    } catch (error) {
      console.error('Error getting escalation status:', error);
      return null;
    }
  }

  /**
   * Get time remaining for current escalation level
   */
  getTimeRemaining(deadline: Date): { minutes: number; seconds: number } {
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();
    
    if (diff <= 0) {
      return { minutes: 0, seconds: 0 };
    }

    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return { minutes, seconds };
  }

  /**
   * Cleanup method to stop periodic checks
   */
  cleanup(): void {
    if (this.escalationCheckInterval) {
      clearInterval(this.escalationCheckInterval);
      this.escalationCheckInterval = null;
    }
  }
}

export const escalationService = new EscalationService();
export default escalationService;
