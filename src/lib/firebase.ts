import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Initialize Firestore with settings to improve connectivity in containerized environments
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");

// Apply settings separately if needed, but for now we'll stick to standard getFirestore 
// which is more compatible with the current SDK version for database selection.

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Validation Helper
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test to Firestore
async function testConnection() {
  try {
    // We attempt to fetch a non-existent doc from the server to verify connectivity
    await getDocFromServer(doc(db, '_connection_test_', 'status'));
    console.log("Firestore connection verified.");
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn("Firestore appears to be offline. This might be due to initial load or restricted network.");
    } else {
      console.error("Firestore connectivity error:", error);
    }
  }
}
testConnection();
