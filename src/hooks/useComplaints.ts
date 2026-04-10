import { useState, useEffect, useCallback } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc,
  Timestamp,
  limit,
  startAfter,
  getDocs
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Complaint } from '../types';
import { useAuth } from '../contexts/AuthContext';

export const useComplaints = () => {
  const { currentUser } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setComplaints([]);
      setLoading(false);
      return;
    }

    let q;
    if (currentUser.role === 'citizen') {
      q = query(
        collection(db, 'complaints'),
        where('userId', '==', currentUser.id),
        orderBy('createdAt', 'desc')
      );
    } else if (currentUser.role === 'officer') {
      q = query(
        collection(db, 'complaints'),
        where('category', '==', currentUser.sector),
        orderBy('updatedAt', 'desc')
      );
    } else {
      q = query(
        collection(db, 'complaints'),
        orderBy('updatedAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const complaintsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        votes: Array.isArray(doc.data().votes) ? doc.data().votes : [],
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
        resolvedAt: doc.data().resolvedAt?.toDate(),
        captchaToken: doc.data().captchaToken || null,
        duplicateChecked: doc.data().duplicateChecked || false,
        similarComplaints: doc.data().similarComplaints || []
      })) as Complaint[];

      setComplaints(complaintsData);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching complaints:', error);
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser]);

  const submitComplaint = useCallback(async (complaintData: Omit<Complaint, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const docRef = await addDoc(collection(db, 'complaints'), {
        ...complaintData,
        votes: [], // Ensure votes is initialized as an empty array
        captchaToken: complaintData.captchaToken || null,
        duplicateChecked: complaintData.duplicateChecked || false,
        similarComplaints: complaintData.similarComplaints || [],
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error submitting complaint:', error);
      throw error;
    }
  }, []);

  const updateComplaintStatus = async (complaintId: string, status: string, officerId?: string) => {
    try {
      const updateData: any = {
        status,
        updatedAt: Timestamp.now(),
      };

      if (officerId) {
        updateData.assignedOfficer = officerId;
      }

      if (status === 'resolved') {
        updateData.resolvedAt = Timestamp.now();
      }

      await updateDoc(doc(db, 'complaints', complaintId), updateData);
    } catch (error) {
      console.error('Error updating complaint:', error);
      throw error;
    }
  };

  const voteComplaint = async (complaintId: string) => {
    try {
      const complaint = complaints.find(c => c.id === complaintId);
      if (!complaint || !currentUser) return;

      // Ensure votes is an array
      const currentVotes = Array.isArray(complaint.votes) ? complaint.votes : [];
      const hasVoted = currentVotes.includes(currentUser.id);
      let newVotes;

      if (hasVoted) {
        newVotes = currentVotes.filter(id => id !== currentUser.id);
      } else {
        newVotes = [...currentVotes, currentUser.id];
      }

      await updateDoc(doc(db, 'complaints', complaintId), {
        votes: newVotes,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error voting complaint:', error);
      throw error;
    }
  };

  return {
    complaints,
    loading,
    submitComplaint,
    updateComplaintStatus,
    voteComplaint
  };
};