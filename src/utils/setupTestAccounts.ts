import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { User } from '../types';
import toast from 'react-hot-toast';

export const setupTestCitizenAccounts = async () => {
  console.log('🔧 Setting up test citizen accounts...');
  
  const testCitizens = [
    {
      email: 'test@citizen.com',
      password: 'test123',
      name: 'Test Citizen'
    },
    {
      email: 'user@example.com',
      password: 'password123',
      name: 'John Doe'
    }
  ];
  
  for (const citizen of testCitizens) {
    try {
      // Try to create the account
      const { user } = await createUserWithEmailAndPassword(auth, citizen.email, citizen.password);
      
      const citizenData: User = {
        id: user.uid,
        email: citizen.email,
        name: citizen.name,
        role: 'citizen',
        createdAt: new Date(),
        lastLogin: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), citizenData);
      console.log(`✅ Created account for ${citizen.name} (${citizen.email})`);
      
      // Sign out after creating the account
      await auth.signOut();
      
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        console.log(`ℹ️ Account already exists for ${citizen.email}`);
      } else {
        console.error(`❌ Error creating account for ${citizen.email}:`, error);
      }
    }
  }
  
  console.log('🎉 Test citizen accounts setup complete!');
  toast.success('Test citizen accounts are ready for testing!');
};
