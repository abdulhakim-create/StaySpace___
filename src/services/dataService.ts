import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  writeBatch
} from "firebase/firestore";
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";
import { db, auth, googleProvider, OperationType, handleFirestoreError } from "../lib/firebase";
import { Kost, User } from "../types";

// INITIAL_KOSTS berisi data yang sudah Anda upload sebelumnya
const INITIAL_KOSTS: Kost[] = [
  {
    id: "1",
    name: "Kost Exclusive Menteng",
    location: "Jakarta Pusat",
    price: 3500000,
    type: "Campur",
    rating: 4.8,
    images: [
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=800"
    ],
    facilities: ["AC", "WiFi", "Kamar Mandi Dalam", "Parkir"],
    description: "Kost mewah di jantung Jakarta dengan akses mudah ke perkantoran Sudirman dan Thamrin.",
    contact: "081234567890",
    ownerId: "admin",
    nearCampus: false,
    isExclusive: true,
    isFeatured: true
  },
  {
    id: "1777865153410",
    name: "Kost putra UMM",
    location: "Malang",
    price: 800000,
    type: "Putra",
    description: "Deket kampus UMM,UNISMA,UB",
    contact: "081234567798",
    facilities: ["AC", "WIFI", "KASUR", "LISTRIK"],
    images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800"],
    rating: 5,
    ownerId: "admin", // Diubah ke admin agar muncul untuk user demo
    nearCampus: true,
    isExclusive: false,
    isFeatured: false
  },
  {
    id: "1777865421826",
    name: "StaySpace Malang",
    location: "Malang",
    price: 900000,
    type: "Campur",
    description: "5 menit ke UMM,10 menit ke UNISMA,15 menit ke UB",
    contact: "081521560291",
    facilities: ["AC", "WIFI", "LISTRIK", "KM DALAM", "WATER HEATER"],
    images: ["https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&q=80&w=800"],
    rating: 5,
    ownerId: "admin",
    nearCampus: true,
    isExclusive: true,
    isFeatured: true
  }
];

const STORAGE_KEYS = {
  KOSTS: "stayspace_kosts",
  USERS: "stayspace_users",
  FAVORITES: "stayspace_favorites_"
};

export const dataService = {
  // Auth
  loginWithGoogle: async (): Promise<{ success: boolean; user?: User; message?: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;
      
      const userRef = doc(db, "users", firebaseUser.uid);
      const userSnap = await getDoc(userRef);
      
      let userData: User;
      if (!userSnap.exists()) {
        userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || "User",
          email: firebaseUser.email || "",
          role: (firebaseUser.email === "abdulhakim271010@gmail.com" || firebaseUser.email === "Stayspace@gmail.com") ? "owner" : "user"
        };
        await setDoc(userRef, userData);
      } else {
        userData = userSnap.data() as User;
      }
      
      return { success: true, user: userData };
    } catch (error) {
      console.error("Login Error:", error);
      return { success: false, message: "Gagal login dengan Google" };
    }
  },

  logout: async () => {
    await signOut(auth);
  },

  getCurrentUser: async (): Promise<User | null> => {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        unsubscribe();
        if (firebaseUser) {
          const userSnap = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userSnap.exists()) {
            resolve(userSnap.data() as User);
          } else {
            // If user exists in Auth but not Firestore, create profile
            const userData: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              role: (firebaseUser.email === "abdulhakim271010@gmail.com" || firebaseUser.email === "Stayspace@gmail.com") ? "owner" : "user"
            };
            await setDoc(doc(db, "users", firebaseUser.uid), userData);
            resolve(userData);
          }
        } else {
          resolve(null);
        }
      });
    });
  },

  updateProfile: async (userId: string, name: string): Promise<User> => {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { name, updatedAt: new Date().toISOString() });
      const updated = await getDoc(userRef);
      return updated.data() as User;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
      throw error;
    }
  },

  // Kosts
  getKosts: async (): Promise<Kost[]> => {
    try {
      const kostsCollection = collection(db, "kosts");
      // Add a timeout to the database fetch
      const fetchPromise = getDocs(kostsCollection);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));
      
      const snapshot = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (!snapshot) {
        throw new Error("Firestore timeout");
      }

      let list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Kost));
      
      // MIGRATION LOGIC: Jika Firebase masih kosong, ambil dari localStorage atau INITIAL_KOSTS
      if (list.length === 0) {
        const saved = localStorage.getItem(STORAGE_KEYS.KOSTS);
        const localKosts: Kost[] = saved ? JSON.parse(saved) : INITIAL_KOSTS;
        
        // Coba migrasikan ke Firebase jika user sudah login
        const user = auth.currentUser;
        if (user) {
          try {
            const batch = writeBatch(db);
            localKosts.forEach(k => {
              const docRef = doc(db, "kosts", k.id);
              // Claim ownership if it's currently a system placeholder or admin
              const updatedK = { ...k };
              if (updatedK.ownerId === "admin" || updatedK.ownerId === "owner1") {
                updatedK.ownerId = user.uid;
              }
              batch.set(docRef, updatedK);
            });
            await batch.commit();
            
            // Re-fetch to ensure we have the correct data with updated ownerIds
            const freshSnapshot = await getDocs(collection(db, "kosts"));
            return freshSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Kost));
          } catch (e) {
            console.warn("Migration failed during batch commit:", e);
          }
        }
        return localKosts;
      }
      
      // Sync local storage so it serves as up-to-date fallback
      localStorage.setItem(STORAGE_KEYS.KOSTS, JSON.stringify(list));
      return list;
    } catch (error) {
      console.warn("Firestore getKosts error, falling back to local:", error);
      // Fallback ke local storage jika Firestore gagal
      const saved = localStorage.getItem(STORAGE_KEYS.KOSTS);
      return saved ? JSON.parse(saved) : INITIAL_KOSTS;
    }
  },

  getKostById: async (id: string): Promise<Kost | undefined> => {
    try {
      const docRef = doc(db, "kosts", id);
      const fetchPromise = getDoc(docRef);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
      
      const docSnap = await Promise.race([fetchPromise, timeoutPromise]);

      if (docSnap && (docSnap as any).exists()) {
        return { id: (docSnap as any).id, ...(docSnap as any).data() } as Kost;
      }
      // Fallback
      const kosts = await dataService.getKosts();
      return kosts.find(k => k.id === id);
    } catch (error) {
      console.warn("getKostById error:", error);
      const kosts = await dataService.getKosts();
      return kosts.find(k => k.id === id);
    }
  },

  saveKost: async (kost: Partial<Kost>): Promise<Kost> => {
    const id = kost.id || Date.now().toString();
    const data = {
      ...kost,
      id,
      updatedAt: new Date().toISOString()
    };
    
    if (!kost.id) {
      (data as any).createdAt = new Date().toISOString();
      if (!(data as any).rating) (data as any).rating = 5.0;
      if (!(data as any).images || (data as any).images.length === 0) {
        (data as any).images = ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800"];
      }
    }

    // Always update LocalStorage first as the most reliable source for quick edits
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.KOSTS);
      let localKosts: Kost[] = saved ? JSON.parse(saved) : [...INITIAL_KOSTS];
      
      if (kost.id) {
        const index = localKosts.findIndex(k => k.id === id);
        if (index !== -1) {
          localKosts[index] = { ...localKosts[index], ...data } as Kost;
        } else {
          localKosts.push(data as Kost);
        }
      } else {
        localKosts.push(data as Kost);
      }
      localStorage.setItem(STORAGE_KEYS.KOSTS, JSON.stringify(localKosts));
    } catch (e) {
      console.warn("Local storage update failed:", e);
    }

    try {
      const docRef = doc(db, "kosts", id);
      await setDoc(docRef, data, { merge: true });
      return data as Kost;
    } catch (error) {
      console.warn("Firebase save failed, but data saved locally:", error);
      // Return data anyway since we saved it to local storage
      return data as Kost;
    }
  },

  deleteKost: async (id: string) => {
    try {
      await deleteDoc(doc(db, "kosts", id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `kosts/${id}`);
    }
  },

  getOwnerKosts: async (ownerId: string): Promise<Kost[]> => {
    try {
      const q = query(collection(db, "kosts"), where("ownerId", "==", ownerId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Kost));
    } catch (error) {
      console.error("getOwnerKosts error:", error);
      return [];
    }
  },

  // Favorites
  getFavorites: async (userId: string): Promise<string[]> => {
    try {
      const q = collection(db, "users", userId, "favorites");
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data().kostId);
    } catch (error) {
      return [];
    }
  },

  toggleFavorite: async (userId: string, kostId: string): Promise<boolean> => {
    try {
      const favRef = doc(db, "users", userId, "favorites", kostId);
      const favSnap = await getDoc(favRef);
      if (favSnap.exists()) {
        await deleteDoc(favRef);
        return false;
      } else {
        await setDoc(favRef, { kostId, createdAt: new Date().toISOString() });
        return true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/favorites/${kostId}`);
      throw error;
    }
  }
};
