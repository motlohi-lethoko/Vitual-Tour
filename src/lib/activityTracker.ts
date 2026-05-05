import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebase";

export enum UserAction {
    SECTOR_ENTER = "SECTOR_ENTER",
    ASCENT_START = "ASCENT_START",
    ASCENT_COMPLETE = "ASCENT_COMPLETE",
    POI_DISCOVERY = "POI_DISCOVERY",
    AI_GUIDE_QUERY = "AI_GUIDE_QUERY",
    SIMULATION_START = "SIMULATION_START"
}

export async function logUserActivity(action: UserAction, sector: string, metadata: any = {}) {
    const user = auth.currentUser;
    if (!user) return;

    try {
        const path = `users/${user.uid}/activities`;
        await addDoc(collection(db, path), {
            userId: user.uid,
            action,
            sector,
            timestamp: serverTimestamp(),
            metadata
        });
    } catch (error) {
        console.error("Error logging activity:", error);
    }
}
