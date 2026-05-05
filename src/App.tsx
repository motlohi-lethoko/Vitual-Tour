import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Auth from "./pages/Auth";
import ExperienceView from "./pages/ExperienceView";
import VirtualTour from "./pages/VirtualTour";
import Navbar from "./components/layout/Navbar";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let userUnsub: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (userUnsub) {
        userUnsub();
        userUnsub = null;
      }

      if (user) {
        // Use onSnapshot to handle the race condition when a new user is created in Auth.tsx
        userUnsub = onSnapshot(doc(db, "users", user.uid), (userDoc) => {
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setIsAdmin(userData?.role === 'admin' || user.email === 'motlohilethoko@gmail.com' || user.email === 'metaversetour2025@gmail.com');
          } else {
            // If doc doesn't exist yet, we still check the email for hardcoded admin
            setIsAdmin(user.email === 'motlohilethoko@gmail.com' || user.email === 'metaversetour2025@gmail.com');
          }
          setLoading(false);
        }, (error) => {
          console.error("Failed to load user profile:", error);
          if (!(error instanceof Error && error.message.includes('offline'))) {
            // Don't throw here to avoid crashing the whole app, but log it
            // We'll trust the default isAdmin (false)
          }
          setLoading(false);
        });
      } else {
        setIsAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (userUnsub) userUnsub();
    };
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black text-white font-mono">
        LOADING METAVERSE...
      </div>
    );
  }

  const preferredRole = sessionStorage.getItem('auth_choice');
  const shouldGoToAdmin = isAdmin && (preferredRole === 'admin' || !preferredRole);

  return (
    <Router>
      <div className="min-h-screen bg-[#050505] text-white flex flex-col">
        <Navbar user={user} isAdmin={isAdmin} />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={!user ? <Auth /> : <Navigate to={shouldGoToAdmin ? "/admin-dashboard" : "/dashboard"} />} />
            <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/auth" />} />
            <Route path="/admin-dashboard" element={isAdmin ? <AdminDashboard /> : <Navigate to="/dashboard" />} />
            <Route path="/experience/:id" element={user ? <ExperienceView /> : <Navigate to="/auth" />} />
            <Route path="/virtual-tour" element={<VirtualTour />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
