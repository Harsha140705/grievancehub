import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "AIzaSyBSZ3WfEy2iaxJB52z2bb04-Ebg2L1Nz7U",
  authDomain: "complainit-bc3e0.firebaseapp.com",
  projectId: "complainit-bc3e0",
  storageBucket: "complainit-bc3e0.firebasestorage.app",
  messagingSenderId: "307083452541",
  appId: "1:307083452541:web:c3827364e05902d0f4d114",
  measurementId: "G-Y02GGGMD4J"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const messaging = getMessaging(app);

export default app;