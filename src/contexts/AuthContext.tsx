import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { User, GOVERNMENT_OFFICERS } from '../types';
import toast from 'react-hot-toast';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signup: (email: string, password: string, name: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async (email: string, password: string) => {
    try {
      // Check if this is a government officer
      const officer = GOVERNMENT_OFFICERS.find(o => o.email === email && o.password === password);
      
      if (officer) {
        // For government officers, try to sign in, and if they don't exist, create them
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (signInError: any) {
          console.log('Sign in error for officer:', signInError.code);
          // Firebase returns auth/invalid-credential for non-existent users
          if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential') {
            try {
              // Create the officer account if it doesn't exist
              const { user } = await createUserWithEmailAndPassword(auth, email, password);
              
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
              toast.success('Government officer account created and logged in successfully!');
            } catch (createError: any) {
              console.error('Error creating officer account:', createError);
              if (createError.code === 'auth/email-already-in-use') {
                // Account already exists, try signing in again
                await signInWithEmailAndPassword(auth, email, password);
              } else {
                throw createError;
              }
            }
          } else {
            throw signInError;
          }
        }
      } else {
        // Regular user login
        await signInWithEmailAndPassword(auth, email, password);
      }
      
      toast.success('Successfully logged in!');
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error('Failed to login. Please check your credentials.');
      throw error;
    }
  };

  const signup = async (email: string, password: string, name: string, phone?: string) => {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      
      const userData: User = {
        id: user.uid,
        email,
        name,
        role: 'citizen',
        phone,
        createdAt: new Date(),
        lastLogin: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), userData);
      toast.success('Account created successfully!');
    } catch (error: any) {
      toast.error('Failed to create account. Please try again.');
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const { user } = await signInWithPopup(auth, provider);
      
      // Check if user already exists in our database
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (!userDoc.exists()) {
        // Create new user data for Google sign-in
        const userData: User = {
          id: user.uid,
          email: user.email || '',
          name: user.displayName || 'Google User',
          role: 'citizen', // Google sign-in is only for citizens
          createdAt: new Date(),
          lastLogin: new Date()
        };

        await setDoc(doc(db, 'users', user.uid), userData);
        toast.success('Google account linked successfully!');
      } else {
        // Check if existing user is a citizen (Google sign-in only for citizens)
        const existingUser = userDoc.data() as User;
        if (existingUser.role !== 'citizen') {
          await signOut(auth);
          toast.error('Google sign-in is only available for citizens');
          return;
        }
      }
      
      toast.success('Successfully logged in with Google!');
    } catch (error: any) {
      console.error('Google login error:', error);
      if (error.code === 'auth/popup-closed-by-user') {
        toast.error('Sign-in was cancelled');
      } else {
        toast.error('Failed to login with Google. Please try again.');
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      toast.success('Successfully logged out!');
    } catch (error: any) {
      toast.error('Failed to logout');
      throw error;
    }
  };

  const getUserData = async (firebaseUser: FirebaseUser): Promise<User | null> => {
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      
      if (userDoc.exists()) {
        return { ...userDoc.data(), id: firebaseUser.uid } as User;
      }

      // Check if user is a government officer
      const officer = GOVERNMENT_OFFICERS.find(o => o.email === firebaseUser.email);
      if (officer) {
        const officerData: User = {
          id: firebaseUser.uid,
          email: officer.email,
          name: officer.name,
          role: 'officer',
          sector: officer.sector,
          createdAt: new Date(),
          lastLogin: new Date()
        };

        await setDoc(doc(db, 'users', firebaseUser.uid), officerData);
        return officerData;
      }

      return null;
    } catch (error) {
      console.error('Error fetching user data:', error);
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userData = await getUserData(firebaseUser);
        setCurrentUser(userData);
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    loading,
    login,
    loginWithGoogle,
    signup,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};