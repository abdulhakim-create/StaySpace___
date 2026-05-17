/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Landmark, Castle, Building2, Mountain, Tent, Church, Map, Palmtree } from "lucide-react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import KostDetail from "./pages/KostDetail";
import Favorites from "./pages/Favorites";
import Dashboard from "./pages/Dashboard";
import AddKost from "./pages/AddKost";
import Profile from "./pages/Profile";
import { Toaster } from "@/components/ui/sonner";
import { User } from "./types";
import { dataService } from "./services/dataService";
import { auth } from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export default function App() {
  const [authState, setAuthState] = useState<{ user: User | null; token: string | null; loading: boolean }>({
    user: null,
    token: null,
    loading: true
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Terpopuler");
  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("stayspace_theme");
      if (saved) return saved;
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // Add a timeout fallback for user profile fetching
          const userPromise = dataService.getCurrentUser();
          const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
          
          const user = await Promise.race([userPromise, timeoutPromise]);
          
          if (user) {
            setAuthState({ user, token: await firebaseUser.getIdToken(), loading: false });
          } else {
            // Fallback to minimal user info from Firebase Auth if Firestore hangs
            const fallbackUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              role: (firebaseUser.email === "abdulhakim271010@gmail.com" || firebaseUser.email === "Stayspace@gmail.com") ? "owner" : "user"
            };
            setAuthState({ user: fallbackUser, token: await firebaseUser.getIdToken(), loading: false });
          }
        } else {
          setAuthState({ user: null, token: null, loading: false });
        }
      } catch (error) {
        console.error("Auth init error:", error);
        setAuthState({ user: null, token: null, loading: false });
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("stayspace_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === "light" ? "dark" : "light");
  };

  const handleLogin = (data: { user: User; token: string }) => {
    setAuthState({ user: data.user, token: data.token, loading: false });
  };

  const handleUpdateUser = (updatedUser: User) => {
    setAuthState(prev => ({ ...prev, user: updatedUser }));
  };

  const handleLogout = async () => {
    await dataService.logout();
    setAuthState({ user: null, token: null, loading: false });
  };

  // Allow the app to render even if still loading auth (NavBar will handle null user)
  // This prevents the "only STAYSPACE text" hang

  // Helper for protected routes
  const ProtectedRoute = ({ children, requiredRole }: { children: React.ReactNode, requiredRole?: string }) => {
    if (!authState.user) return <Navigate to="/login" replace />;
    if (requiredRole && authState.user.role !== requiredRole) return <Navigate to="/" replace />;
    return <>{children}</>;
  };

  return (
    <Router>
      <div className="min-h-screen font-sans antialiased relative text-foreground selection:bg-indigo-500/30">
        {/* Vibrant & Engaging Background */}
        <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none bg-slate-50 dark:bg-zinc-950">
          {/* Subtle Dynamic Mesh Gradient */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/60 via-purple-50/40 to-rose-100/50 dark:from-indigo-950/20 dark:via-zinc-950 dark:to-rose-950/20"></div>
          
          {/* Colorful Floating Orbs */}
          <div className="absolute top-0 right-0 -translate-y-12 translate-x-1/3 w-[800px] h-[700px] rounded-[100%] bg-indigo-300/40 dark:bg-indigo-900/20 blur-[130px] mix-blend-multiply dark:mix-blend-screen opacity-80 animate-pulse duration-[10000ms]" />
          <div className="absolute bottom-0 left-0 translate-y-1/3 -translate-x-1/3 w-[700px] h-[700px] rounded-[100%] bg-rose-300/40 dark:bg-rose-900/20 blur-[120px] mix-blend-multiply dark:mix-blend-screen opacity-70 animate-pulse duration-[8000ms]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] rounded-[100%] bg-cyan-200/30 dark:bg-cyan-900/10 blur-[140px] mix-blend-multiply dark:mix-blend-screen opacity-60" />
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-[100%] bg-emerald-200/30 dark:bg-emerald-900/20 blur-[100px] mix-blend-multiply dark:mix-blend-screen opacity-50 animate-pulse duration-[12000ms]" />
          <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] rounded-[100%] bg-amber-200/30 dark:bg-amber-900/20 blur-[110px] mix-blend-multiply dark:mix-blend-screen opacity-60 animate-pulse duration-[9000ms]" />

          {/* Clean Dot Grid Pattern */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMCwwLDAsMC4wNikiLz48L3N2Zz4=')] dark:bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]"></div>
          
          {/* Floating Aesthetic Icons Layer */}
          <div className="absolute inset-0 text-slate-800 dark:text-slate-200 opacity-[0.06] dark:opacity-[0.05] mix-blend-overlay">
            <Landmark className="absolute top-[10%] left-[8%] w-48 h-48 rotate-[-12deg]" />
            <Castle className="absolute top-[35%] right-[5%] w-64 h-64 rotate-[15deg]" />
            <Building2 className="absolute bottom-[10%] left-[10%] w-56 h-56 rotate-[-5deg]" />
            <Mountain className="absolute top-[20%] right-[30%] w-32 h-32 rotate-[8deg]" />
            <Tent className="absolute bottom-[25%] right-[25%] w-40 h-40 rotate-[12deg]" />
            <Church className="absolute top-[60%] left-[20%] w-36 h-36 rotate-[-20deg]" />
            <Map className="absolute top-[55%] right-[40%] w-24 h-24 rotate-[25deg]" />
            <Palmtree className="absolute bottom-[40%] left-[45%] w-24 h-24 rotate-[10deg]" />
          </div>

          {/* Subtle Noise Texture overlay to add rich texture */}
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] dark:opacity-10 mix-blend-overlay"></div>
        </div>

        <Navbar 
          user={authState.user} 
          onLogout={handleLogout} 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <main>
          <Routes>
            <Route 
              path="/" 
              element={
                <Home 
                  user={authState.user} 
                  searchQuery={searchQuery} 
                  setSearchQuery={setSearchQuery}
                  activeCategory={activeCategory}
                  setActiveCategory={setActiveCategory}
                />
              } 
            />
            <Route path="/login" element={authState.user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} />
            <Route path="/register" element={authState.user ? <Navigate to="/" /> : <Register />} />
            <Route path="/profile" element={<ProtectedRoute><Profile user={authState.user} onUpdateUser={handleUpdateUser} /></ProtectedRoute>} />
            <Route path="/kost/:id" element={<KostDetail user={authState.user} />} />
            <Route path="/favorites" element={<ProtectedRoute><Favorites user={authState.user} /></ProtectedRoute>} />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute requiredRole="owner">
                  <Dashboard user={authState.user} />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/add-kost" 
              element={
                <ProtectedRoute requiredRole="owner">
                  <AddKost user={authState.user} />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/edit-kost/:id" 
              element={
                <ProtectedRoute requiredRole="owner">
                  <AddKost user={authState.user} />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </main>
        <Toaster position="top-center" richColors />
      </div>
    </Router>
  );
}


