import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { GOVERNMENT_OFFICERS } from '../types';
import { User } from '../types';
import toast from 'react-hot-toast';

export const setupOfficerAccounts = async () => {
  console.log('🔧 Setting up government officer accounts...');
  
  for (const officer of GOVERNMENT_OFFICERS) {
    try {
      // Try to create the account
      const { user } = await createUserWithEmailAndPassword(auth, officer.email, officer.password);
      
      const officerData: User = {
        id: user.uid,
        email: officer.email,
        name: officer.name,
        role: 'officer',
        sector: officer.sector,
        createdAt: new Date(),
        lastLogin: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), officerData);
      console.log(`✅ Created account for ${officer.name} (${officer.email})`);
      
      // Sign out after creating the account
      await auth.signOut();
      
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        console.log(`ℹ️ Account already exists for ${officer.email}`);
      } else {
        console.error(`❌ Error creating account for ${officer.email}:`, error);
      }
    }
  }
  
  console.log('🎉 Government officer accounts setup complete!');
  toast.success('Government officer accounts are ready for testing!');
};

// Function to check if all officer accounts exist
export const checkOfficerAccounts = async () => {
  console.log('🔍 Checking government officer accounts...');
  
  for (const officer of GOVERNMENT_OFFICERS) {
    try {
      await createUserWithEmailAndPassword(auth, officer.email, officer.password);
      console.log(`✅ ${officer.name} (${officer.email}) - Account exists`);
      await auth.signOut();
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        console.log(`✅ ${officer.name} (${officer.email}) - Account exists`);
      } else {
        console.log(`❌ ${officer.name} (${officer.email}) - Account missing`);
      }
    }
  }
};
