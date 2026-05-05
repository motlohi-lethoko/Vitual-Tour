import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, doc, getDoc, updateDoc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
// Use experimentalForceLongPolling to ensure connectivity in restricted network environments
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, (firebaseConfig as any).firestoreDatabaseId);

export const auth = getAuth(app);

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

export async function rewardXP(userId: string, amount: number) {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
        const data = userSnap.data();
        let newXP = (data.xp || 0) + amount;
        let newLevel = data.level || 1;
        
        // Simple leveling logic: level 1 needs 1000, level 2 needs 2000, etc.
        const xpNeeded = newLevel * 1000;
        if (newXP >= xpNeeded) {
            newXP -= xpNeeded;
            newLevel += 1;
        }
        
        await updateDoc(userRef, {
            xp: newXP,
            level: newLevel
        });
        
        return { leveledUp: newLevel > data.level, newLevel };
    }
}

export async function completeQuest(userId: string, questId: string, xpReward: number) {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
        const completed = userSnap.data().completedQuests || [];
        if (!completed.includes(questId)) {
            await updateDoc(userRef, {
                completedQuests: [...completed, questId]
            });
            await rewardXP(userId, xpReward);
            return true;
        }
    }
    return false;
}
