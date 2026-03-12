/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Book, 
  FileText, 
  Headphones, 
  Layout, 
  User, 
  Upload, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight, 
  Star, 
  Download, 
  Bookmark, 
  Share2, 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward,
  Image as ImageIcon,
  Sparkles,
  ArrowLeft,
  CreditCard,
  Globe,
  Tv,
  Plus,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { Toaster, toast } from 'sonner';
import { ADMOB_CONFIG } from './constants';
import { auth, db } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit,
  serverTimestamp,
  increment,
  addDoc,
  getDocs
} from 'firebase/firestore';

// Types
interface ContentItem {
  id: string;
  title: string;
  author: string;
  category: string;
  type: string;
  description: string;
  thumbnail_url: string;
  file_url: string;
  file_size_mb: number;
  is_premium_only: boolean;
  uploaded_by: string;
  created_at: any;
}

interface User {
  id: string;
  email: string;
  name: string;
  is_premium: number;
  subscription_plan: string;
  subscription_expiry: string | null;
  upload_count: number;
  free_downloads_available: number;
  storage_limit_mb: number;
  storage_used_mb: number;
  created_at: any;
  credits: number;
  subscription: string;
}

interface PaymentMethod {
  id: number;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
  is_default: number;
}

const CATEGORIES_LIST = ["Documents", "eBooks", "Audiobooks", "Magazines", "Sheet Music", "Research Papers"];
const TYPES_LIST = [
  { id: 'all', label: 'All', icon: Layout },
  { id: 'document', label: 'Documents', icon: FileText },
  { id: 'ebook', label: 'eBooks', icon: Book },
  { id: 'audiobook', label: 'Audiobooks', icon: Headphones },
  { id: 'magazine', label: 'Magazines', icon: Layout },
];

// Components
function AdBanner() {
  return (
    <div className="w-full max-w-4xl mx-auto bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm my-4 box-border">
      <div className="bg-zinc-50 px-3 py-1 border-b border-zinc-100 flex justify-between items-center">
        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Ads by Google</span>
        <div className="w-3 h-3 bg-zinc-200 rounded-full flex items-center justify-center text-[8px] text-zinc-400">i</div>
      </div>
      <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4 overflow-hidden">
        <div className="flex items-center gap-4 w-full sm:w-auto min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600 shrink-0">
            <Tv className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-zinc-900 truncate">Gyanhub Premium</p>
            <p className="text-xs text-zinc-500 line-clamp-1 sm:line-clamp-none truncate sm:whitespace-normal">Get unlimited downloads, offline access and an ad-free experience.</p>
          </div>
        </div>
        <button className="w-full sm:w-auto bg-[#4285F4] text-white text-xs px-6 py-2 rounded font-bold hover:bg-[#357ae8] transition-colors shrink-0">
          Learn More
        </button>
      </div>
      <div className="bg-zinc-50 px-3 py-1 border-t border-zinc-100 text-[8px] text-zinc-300 font-mono text-center truncate">
        AdUnit: {ADMOB_CONFIG.BANNER_AD_UNIT}
      </div>
    </div>
  );
}

function NativeAd() {
  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-zinc-200 shadow-sm hover:shadow-md transition-all group relative overflow-hidden my-4 box-border">
      <div className="absolute top-4 right-4 flex items-center gap-1 z-10">
        <span className="bg-[#FBBC05] text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Ad</span>
        <div className="w-3 h-3 bg-zinc-100 rounded-full flex items-center justify-center text-[8px] text-zinc-400">i</div>
      </div>
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 overflow-hidden">
        <div className="w-16 h-16 sm:w-24 sm:h-24 bg-zinc-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-zinc-400 shrink-0 border border-zinc-100">
          <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[9px] sm:text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Recommended for you</div>
          <h3 className="font-bold text-base sm:text-lg text-zinc-900 mb-1 line-clamp-1 truncate">Unlock Your Full Potential</h3>
          <p className="text-xs sm:text-sm text-zinc-500 line-clamp-2 mb-4">Join over 1 million students and professionals learning on Gyanhub. Get access to exclusive research papers, eBooks, and more.</p>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(i => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
              <span className="text-xs text-zinc-400 ml-1">(4.9/5)</span>
            </div>
            <button className="w-full sm:w-auto bg-[#34A853] text-white text-sm px-6 py-2 rounded-full font-bold hover:bg-[#2d9147] transition-all shadow-lg shadow-emerald-200">
              Install Now
            </button>
          </div>
        </div>
      </div>
      <div className="mt-4 sm:mt-6 pt-4 border-t border-zinc-100 text-[8px] text-zinc-300 font-mono flex justify-between items-center overflow-hidden">
        <span className="truncate">Google Ad Services</span>
        <span className="truncate ml-2">ID: {ADMOB_CONFIG.NATIVE_AD_UNIT}</span>
      </div>
    </div>
  );
}

function InterstitialAd({ onComplete }: { onComplete: () => void }) {
  const [timeLeft, setTimeLeft] = useState(5);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      onComplete();
    }
  }, [timeLeft]);

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-center text-white p-4 sm:p-8 overflow-y-auto">
      <div className="absolute top-4 right-4 sm:top-8 sm:right-8 text-lg sm:text-xl font-bold bg-white/10 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center">
        {timeLeft}
      </div>
      <div className="max-w-md w-full space-y-6 sm:space-y-8 text-center">
        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-emerald-600 rounded-2xl sm:rounded-3xl mx-auto flex items-center justify-center shadow-2xl shadow-emerald-600/20">
          <Tv className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>
        <div className="space-y-3 sm:space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold">Watching AdMob Video Ad</h2>
          <p className="text-sm sm:text-base text-zinc-400">Please wait while we verify your ad view. You will be granted download access shortly.</p>
        </div>
        <div className="bg-white/5 p-4 rounded-xl sm:rounded-2xl border border-white/10">
          <p className="text-[9px] sm:text-[10px] font-mono text-zinc-500 break-all">
            AdMob Unit: {ADMOB_CONFIG.VIDEO_AD_UNIT}
          </p>
        </div>
        <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-emerald-500"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 5, ease: "linear" }}
          />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'home' | 'search' | 'detail' | 'upload' | 'profile' | 'reader' | 'image-edit' | 'subscription' | 'offline-library' | 'my-library' | 'storage'>('home');
  const [authView, setAuthView] = useState<'login' | 'signup' | 'forgot' | 'reset'>('login');
  const [offlineContent, setOfflineContent] = useState<ContentItem[]>([]);
  const [categories, setCategories] = useState(CATEGORIES_LIST);
  const [types, setTypes] = useState(TYPES_LIST);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [content, setContent] = useState<ContentItem[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setUser({ id: firebaseUser.uid, ...userDoc.data() } as User);
        } else {
          // Initialize user profile if it doesn't exist
          const newUser: User = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            is_premium: 0,
            subscription_plan: 'free',
            subscription_expiry: null,
            upload_count: 0,
            free_downloads_available: 0,
            storage_limit_mb: 100,
            storage_used_mb: 0,
            created_at: new Date().toISOString(),
            credits: 5,
            subscription: 'free'
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'content'), orderBy('created_at', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContentItem));
      setContent(items);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (e.target as any).email.value;
    const password = (e.target as any).password.value;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success("Welcome back!");
    } catch (error: any) {
      console.error("Login failed", error);
      toast.error(error.message || "Login failed");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (e.target as any).email.value;
    const password = (e.target as any).password.value;
    const name = (e.target as any).name.value;
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const newUser: User = {
        id: result.user.uid,
        email,
        name,
        is_premium: 0,
        subscription_plan: 'free',
        subscription_expiry: null,
        upload_count: 0,
        free_downloads_available: 0,
        storage_limit_mb: 100,
        storage_used_mb: 0,
        created_at: new Date().toISOString(),
        credits: 5,
        subscription: 'free'
      };
      await setDoc(doc(db, 'users', result.user.uid), newUser);
      setUser(newUser);
      toast.success("Account created successfully!");
    } catch (error: any) {
      console.error("Signup failed", error);
      toast.error(error.message || "Signup failed");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setView('home');
      toast.success("Signed out successfully");
    } catch (error) {
      console.error("Sign out failed", error);
    }
  };

  const verifyPayment = async (sessionId: string, userId?: string | null) => {
    try {
      const url = new URL('/api/verify-payment', window.location.origin);
      url.searchParams.set('session_id', sessionId);
      if (userId) url.searchParams.set('userId', userId);
      
      const res = await fetch(url.toString());
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        if (data.download_granted) {
          toast.success("Payment successful! You can now download the content.");
          // If we have a pending item, we could automatically trigger download
          // But since it's a redirect, we might have lost the state of which item it was
          // unless we stored it in localStorage or metadata.
          // Metadata in Stripe session has contentId.
        } else {
          toast.success("Payment successful! Your storage has been upgraded.");
        }
      } else {
        toast.error("Payment verification failed.");
      }
    } catch (error) {
      console.error("Verification failed", error);
    } finally {
      window.history.replaceState({}, document.title, "/");
    }
  };

  const saveToOffline = (item: ContentItem) => {
    const updated = [...offlineContent, item];
    setOfflineContent(updated);
    localStorage.setItem('offline_library', JSON.stringify(updated));
  };
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [adCount, setAdCount] = useState(0);
  const [isWatchingAds, setIsWatchingAds] = useState(false);
  const [downloadPendingItem, setDownloadPendingItem] = useState<ContentItem | null>(null);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = (e.target as any).categoryName.value;
    if (name) {
      const newType = {
        id: name.toLowerCase().replace(/\s+/g, '-'),
        label: name,
        icon: Layout
      };
      setTypes([...types, newType]);
      setCategories([...categories, name]);
      setShowAddCategoryModal(false);
      toast.success(`Category "${name}" added!`);
    }
  };

  const handleSocialLogin = async (provider: string) => {
    // Mock social login for now, can be implemented with Firebase Auth providers
    toast.info(`${provider} login is not implemented yet. Please use email/password.`);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (e.target as any).email.value;
    toast.info("Password reset email functionality is not implemented yet.");
  };


  const handleDownload = async (item: ContentItem) => {
    if (!user) return;
    
    try {
      // Check if already downloaded
      const downloadRef = doc(db, 'users', user.id, 'downloads', item.id);
      const downloadSnap = await getDoc(downloadRef);
      
      if (downloadSnap.exists()) {
        toast.success("Already in your library!");
        saveToOffline(item);
        return;
      }

      // Check user credits/subscription
      if (user.subscription === 'free' && user.credits <= 0) {
        setDownloadPendingItem(item);
        setShowDownloadModal(true);
        return;
      }

      // Process download
      await setDoc(downloadRef, {
        contentId: item.id,
        title: item.title,
        type: item.type,
        downloadedAt: serverTimestamp()
      });

      // Deduct credit if free user
      if (user.subscription === 'free') {
        const userRef = doc(db, 'users', user.id);
        await updateDoc(userRef, {
          credits: increment(-1)
        });
      }

      toast.success("Download started!");
      saveToOffline(item);
    } catch (error) {
      console.error("Download failed", error);
      toast.error("An error occurred while initiating download.");
    }
  };

  const handlePayForDownload = async () => {
    if (!user || !downloadPendingItem) return;
    toast.info("Payment integration is in demo mode. Credits are not deducted.");
    // In a real app, you'd call a cloud function to create a Stripe session
  };

  const startWatchingAds = () => {
    setIsWatchingAds(true);
    setAdCount(0);
  };

  const grantDownloadViaAds = async () => {
    if (!user || !downloadPendingItem) return;
    try {
      const downloadRef = doc(db, 'users', user.id, 'downloads', downloadPendingItem.id);
      await setDoc(downloadRef, {
        contentId: downloadPendingItem.id,
        title: downloadPendingItem.title,
        type: downloadPendingItem.type,
        downloadedAt: serverTimestamp()
      });

      toast.success("Ads completed! Download granted.");
      saveToOffline(downloadPendingItem);
      setShowDownloadModal(false);
      setIsWatchingAds(false);
      setDownloadPendingItem(null);
    } catch (error) {
      console.error("Ad completion failed", error);
      toast.error("Failed to verify ad completion.");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setView('home');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-500 font-medium">Loading Gyanhub...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex items-center justify-center p-4">
        <Toaster position="top-center" richColors />
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 sm:p-12 rounded-[2.5rem] shadow-2xl max-w-md w-full border border-zinc-100"
        >
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-emerald-600/20">G</div>
          </div>
          
          {authView === 'login' && (
            <>
              <h2 className="text-2xl font-bold mb-2 text-center text-zinc-800">Welcome Back</h2>
              <p className="text-zinc-500 text-center mb-8 text-sm">Sign in to access your digital library.</p>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-600 mb-1">Email Address</label>
                  <input name="email" type="email" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="you@example.com" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="block text-sm font-medium text-zinc-600">Password</label>
                    <button type="button" onClick={() => setAuthView('forgot')} className="text-xs text-emerald-600 hover:underline">Forgot password?</button>
                  </div>
                  <input name="password" type="password" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="••••••••" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20">
                  Sign In
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-zinc-500">
                  Don't have an account? 
                  <button onClick={() => setAuthView('signup')} className="text-emerald-600 font-bold ml-1 hover:underline">Create Account</button>
                </p>
              </div>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-100"></div></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-400">Or continue with</span></div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => handleSocialLogin('Google')} className="flex items-center justify-center py-3 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                  <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">G</div>
                </button>
                <button onClick={() => handleSocialLogin('Phone')} className="flex items-center justify-center py-3 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                  <div className="w-5 h-5 bg-zinc-800 rounded-full flex items-center justify-center text-[10px] text-white font-bold">P</div>
                </button>
              </div>
            </>
          )}

          {authView === 'signup' && (
            <>
              <h2 className="text-2xl font-bold mb-2 text-center text-zinc-800">Create Account</h2>
              <p className="text-zinc-500 text-center mb-8 text-sm">Join the world's largest digital library.</p>
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-600 mb-1">Full Name</label>
                  <input name="name" type="text" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-600 mb-1">Email Address</label>
                  <input name="email" type="email" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="you@example.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-600 mb-1">Password</label>
                  <input name="password" type="password" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="••••••••" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20">
                  Create Account
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-zinc-500">
                  Already have an account? 
                  <button onClick={() => setAuthView('login')} className="text-emerald-600 font-bold ml-1 hover:underline">Sign In</button>
                </p>
              </div>
            </>
          )}

          {authView === 'forgot' && (
            <>
              <h2 className="text-2xl font-bold mb-2 text-center text-zinc-800">Reset Password</h2>
              <p className="text-sm text-zinc-500 text-center mb-8 leading-relaxed">Enter your email and we'll send you a link to reset your password.</p>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-600 mb-1">Email Address</label>
                  <input name="email" type="email" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="you@example.com" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all">
                  Send Reset Link
                </button>
                <button type="button" onClick={() => setAuthView('login')} className="w-full text-zinc-500 text-sm hover:underline font-medium">Back to Login</button>
              </form>
            </>
          )}

          <div className="mt-6 text-center text-sm text-zinc-500">
            Contact support if you need help with your account.
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F2ED] text-zinc-900 font-sans">
      <Toaster position="top-center" richColors />
      {/* Navigation */}
      <nav className="bg-white border-b border-zinc-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-8">
              <div 
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => setView('home')}
              >
                <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold">G</div>
                <span className="font-bold text-xl hidden sm:block">Gyanhub</span>
              </div>
              <div className="hidden md:flex items-center gap-6">
                {types.map(type => (
                  <button
                    key={type.id}
                    onClick={() => {
                      setSelectedType(type.id);
                      setView('home');
                    }}
                    className={`text-sm font-medium transition-colors ${selectedType === type.id ? 'text-emerald-600' : 'text-zinc-500 hover:text-zinc-900'}`}
                  >
                    {type.label}
                  </button>
                ))}
                <button 
                  onClick={() => setShowAddCategoryModal(true)}
                  className="p-1.5 bg-zinc-100 rounded-lg text-zinc-500 hover:bg-emerald-50 hover:text-emerald-600 transition-all"
                  title="Add New Category"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 max-w-md mx-8 hidden lg:block">
              <form onSubmit={handleSearch} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books, documents, and more..."
                  className="w-full bg-zinc-100 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </form>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => setView('upload')}
                className="hidden sm:flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
              >
                <Upload className="w-4 h-4" />
                Upload
              </button>
              <button 
                onClick={() => setView('image-edit')}
                className="hidden sm:flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
              >
                <ImageIcon className="w-4 h-4" />
                AI Edit
              </button>
              <div className="relative">
                <button 
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center overflow-hidden border border-zinc-300"
                >
                  <User className="w-5 h-5 text-zinc-600" />
                </button>
                <AnimatePresence>
                  {isMenuOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-zinc-100 py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-zinc-100 mb-2">
                        <p className="text-sm font-semibold truncate">{user.name}</p>
                        <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                        <div className="mt-2 bg-emerald-50 p-2 rounded-lg">
                          <p className="text-[10px] font-bold text-emerald-700 uppercase">Rewards & Storage</p>
                          <p className="text-xs text-emerald-600">{user.upload_count} Uploads</p>
                          <p className="text-xs text-emerald-600">{user.free_downloads_available} Free Downloads</p>
                          <div className="mt-1">
                            <div className="flex justify-between text-[10px] text-emerald-700 mb-0.5">
                              <span>Storage</span>
                              <span>{Math.round(user.storage_used_mb)} / {user.storage_limit_mb}MB</span>
                            </div>
                            <div className="w-full bg-emerald-200 h-1 rounded-full overflow-hidden">
                              <div 
                                className="bg-emerald-600 h-full transition-all" 
                                style={{ width: `${Math.min(100, (user.storage_used_mb / user.storage_limit_mb) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      <button onClick={() => { setView('my-library'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2">
                        <Book className="w-4 h-4" /> My Library
                      </button>
                      <button onClick={() => { setView('storage'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2">
                        <Layout className="w-4 h-4" /> Cloud Storage
                      </button>
                      <button onClick={() => { setView('offline-library'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2">
                        <Download className="w-4 h-4" /> Offline Library
                      </button>
                      <button onClick={() => { setView('profile'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2">
                        <Settings className="w-4 h-4" /> Settings
                      </button>
                      <button onClick={() => { setView('subscription'); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-500" /> Subscription
                      </button>
                      <button onClick={() => setUser(null)} className="w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 flex items-center gap-2 text-red-600">
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'home' && (
          <div className="space-y-12">
            {/* Hero Section */}
            <section className="relative rounded-3xl overflow-hidden bg-zinc-900 text-white p-8 sm:p-12">
              <div className="relative z-10 max-w-2xl">
                <h1 className="text-4xl sm:text-5xl font-bold mb-6 leading-tight">
                  The world's largest digital library.
                </h1>
                <p className="text-zinc-400 text-lg mb-8">
                  Access millions of ebooks, audiobooks, magazines, and documents. Read anywhere, anytime.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-full font-semibold transition-colors">
                    Start Free Trial
                  </button>
                  <button className="bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-full font-semibold backdrop-blur-sm transition-colors">
                    Browse Categories
                  </button>
                  <button 
                    onClick={() => setShowAddCategoryModal(true)}
                    className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 px-8 py-3 rounded-full font-semibold backdrop-blur-sm transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Add Custom Category
                  </button>
                </div>
              </div>
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-600/20 to-transparent hidden lg:block" />
            </section>

            {/* Ad Placeholder */}
            {!user.is_premium && (
              <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-zinc-300 w-12 h-12 rounded-lg flex items-center justify-center text-zinc-500 font-bold text-xs">AD</div>
                  <div>
                    <p className="font-semibold text-sm">Upgrade to Premium</p>
                    <p className="text-xs text-zinc-500">Enjoy an ad-free experience and offline reading.</p>
                  </div>
                </div>
                <button className="text-emerald-600 text-sm font-bold hover:underline">Learn More</button>
              </div>
            )}

            {/* Content Sections */}
            <div className="space-y-12">
              <ContentRow title="Trending Now" items={content} onSelect={(item) => { setSelectedContent(item); setView('detail'); }} isPremium={user.is_premium === 1} />
              {!user.is_premium && <AdBanner />}
              <ContentRow title="Recommended for You" items={content.slice().reverse()} onSelect={(item) => { setSelectedContent(item); setView('detail'); }} isPremium={user.is_premium === 1} />
              <ContentRow title="New Releases" items={content.filter(i => i.type === 'ebook')} onSelect={(item) => { setSelectedContent(item); setView('detail'); }} isPremium={user.is_premium === 1} />
            </div>
            {!user.is_premium && content.length > 5 && <AdBanner />}
          </div>
        )}

        {view === 'detail' && selectedContent && (
          <ContentDetail 
            item={selectedContent} 
            onBack={() => setView('home')} 
            onRead={() => setView('reader')}
            onDownload={() => handleDownload(selectedContent)}
            isPremium={user.is_premium === 1}
          />
        )}

        {view === 'reader' && selectedContent && (
          <ReaderView 
            item={selectedContent} 
            onBack={() => setView('detail')} 
          />
        )}

        {view === 'upload' && (
          <UploadView 
            user={user} 
            categories={categories}
            setShowAddCategoryModal={setShowAddCategoryModal}
            onSuccess={() => { setView('home'); }} 
            onBack={() => setView('home')}
          />
        )}

        {view === 'image-edit' && (
          <ImageEditView onBack={() => setView('home')} />
        )}

        {view === 'subscription' && (
          <SubscriptionView 
            user={user} 
            onUpdate={(updatedUser) => setUser(updatedUser)}
            onBack={() => setView('home')} 
          />
        )}

        {view === 'offline-library' && (
          <OfflineLibraryView 
            user={user}
            items={offlineContent} 
            onBack={() => setView('home')} 
            onRead={(item) => { setSelectedContent(item); setView('reader'); }}
          />
        )}

        {view === 'my-library' && (
          <MyLibraryView 
            user={user} 
            onBack={() => setView('home')} 
            onSelect={(item) => { setSelectedContent(item); setView('detail'); }}
          />
        )}

        {view === 'storage' && (
          <StorageView 
            user={user} 
            onUpdate={(u) => setUser(u)}
            onBack={() => setView('home')} 
          />
        )}

        {view === 'profile' && (
          <ProfileView 
            user={user} 
            onBack={() => setView('home')} 
            content={content}
            setDownloadPendingItem={setDownloadPendingItem}
            setIsWatchingAds={setIsWatchingAds}
            setView={setView}
          />
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showAddCategoryModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Add New Category</h3>
                <button onClick={() => setShowAddCategoryModal(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleAddCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Category Name</label>
                  <input name="categoryName" required placeholder="e.g. Science Fiction, Biography" className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all mt-4">
                  Add Category
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isWatchingAds && (
          <InterstitialAd onComplete={() => {
            if (showDownloadModal) {
              const nextCount = adCount + 1;
              setAdCount(nextCount);
              if (nextCount >= 6) {
                grantDownloadViaAds();
              } else {
                // Show next ad after a tiny delay to reset the component
                setIsWatchingAds(false);
                setTimeout(() => setIsWatchingAds(true), 100);
              }
            } else {
              setIsWatchingAds(false);
              toast.success("Ad view verified!");
            }
          }} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDownloadModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-zinc-100"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-zinc-900">Download Options</h3>
                  <p className="text-zinc-500 text-sm mt-1">Choose how you want to unlock this content for offline reading.</p>
                </div>
                <button onClick={() => !isWatchingAds && setShowDownloadModal(false)} className="p-2 hover:bg-zinc-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid gap-4">
                <button 
                  onClick={handlePayForDownload}
                    className="flex items-center gap-4 p-6 rounded-2xl border-2 border-zinc-100 hover:border-emerald-600 hover:bg-emerald-50 transition-all text-left group"
                  >
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900">Pay ₹20</h4>
                      <p className="text-xs text-zinc-500">Instant unlock with UPI or Card</p>
                    </div>
                  </button>

                  <button 
                    onClick={startWatchingAds}
                    className="flex items-center gap-4 p-6 rounded-2xl border-2 border-zinc-100 hover:border-emerald-600 hover:bg-emerald-50 transition-all text-left group"
                  >
                    <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <Tv className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900">Watch 6 Ads</h4>
                      <p className="text-xs text-zinc-500">Unlock for free by viewing ads</p>
                    </div>
                  </button>

                  <div className="mt-4 p-4 bg-zinc-50 rounded-xl flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-zinc-500 leading-relaxed">
                      Premium members get unlimited offline downloads without ads or extra payments. 
                      <button onClick={() => { setShowDownloadModal(false); setView('subscription'); }} className="text-emerald-600 font-bold ml-1 hover:underline">Upgrade Now</button>
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-100 px-6 py-3 flex justify-between items-center z-50 md:hidden">
        <button onClick={() => setView('home')} className={`flex flex-col items-center gap-1 ${view === 'home' ? 'text-emerald-600' : 'text-zinc-400'}`}>
          <Layout className="w-5 h-5" />
          <span className="text-[10px] font-bold">Home</span>
        </button>
        <button onClick={() => setView('my-library')} className={`flex flex-col items-center gap-1 ${view === 'my-library' ? 'text-emerald-600' : 'text-zinc-400'}`}>
          <Book className="w-5 h-5" />
          <span className="text-[10px] font-bold">Library</span>
        </button>
        <button onClick={() => setView('upload')} className={`flex flex-col items-center gap-1 ${view === 'upload' ? 'text-emerald-600' : 'text-zinc-400'}`}>
          <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white -mt-8 shadow-lg shadow-emerald-600/40">
            <Upload className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-bold">Upload</span>
        </button>
        <button onClick={() => setView('offline-library')} className={`flex flex-col items-center gap-1 ${view === 'offline-library' ? 'text-emerald-600' : 'text-zinc-400'}`}>
          <Download className="w-5 h-5" />
          <span className="text-[10px] font-bold">Offline</span>
        </button>
        <button onClick={() => setView('profile')} className={`flex flex-col items-center gap-1 ${view === 'profile' ? 'text-emerald-600' : 'text-zinc-400'}`}>
          <User className="w-5 h-5" />
          <span className="text-[10px] font-bold">Profile</span>
        </button>
      </nav>
    </div>
  );
}

function MyLibraryView({ user, onBack, onSelect }: { user: User, onBack: () => void, onSelect: (item: ContentItem) => void }) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLibrary();
  }, []);

  const fetchLibrary = async () => {
    try {
      const res = await fetch(`/api/user/${user.id}/library`);
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch library", error);
      toast.error("Failed to load your library.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">My Library</h2>
          <p className="text-zinc-500">All your uploaded books and documents in one place.</p>
        </div>
        <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-6 h-6" /></button>
      </div>

      {user.is_premium === 0 && <AdBanner />}

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-zinc-200">
          <Book className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <p className="text-zinc-500">You haven't uploaded any books yet.</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {items.map((item, index) => (
              <React.Fragment key={item.id}>
                <motion.div 
                  whileHover={{ y: -5 }}
                  className="group cursor-pointer"
                  onClick={() => onSelect(item)}
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden bg-zinc-200 shadow-md mb-3 relative">
                    <img 
                      src={item.thumbnail_url} 
                      alt={item.title} 
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <h3 className="font-bold text-sm line-clamp-2 group-hover:text-emerald-600 transition-colors">{item.title}</h3>
                  <p className="text-xs text-zinc-500 mt-1">{item.author}</p>
                </motion.div>
                {user.is_premium === 0 && (index + 1) % 4 === 0 && (
                  <div className="col-span-full py-4">
                    <NativeAd />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
          {user.is_premium === 0 && items.length > 4 && <AdBanner />}
        </div>
      )}
    </motion.div>
  );
}

function StorageView({ user, onUpdate, onBack }: { user: User, onUpdate: (u: User) => void, onBack: () => void }) {
  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState('INR');

  const plans = [
    { id: '100gb', label: '100 GB', amount_mb: 102400, base_price: 130, usd_price: 1.99 },
    { id: '200gb', label: '200 GB', amount_mb: 204800, base_price: 210, usd_price: 2.99 },
    { id: '2tb', label: '2 TB', amount_mb: 2048000, base_price: 650, usd_price: 9.99 },
  ];

  const PLATFORM_FEE_INR = 80;
  const PLATFORM_FEE_USD = 0.99;

  const handleBuyStorage = async (plan: any) => {
    setLoading(true);
    const PLATFORM_FEE = currency === 'INR' ? 80 : currency === 'USD' ? 0.99 : currency === 'EUR' ? 0.89 : 0.79;
    const basePrice = currency === 'INR' ? plan.base_price : plan.usd_price;
    const amount = basePrice + PLATFORM_FEE;

    try {
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          planId: plan.id,
          amount: amount,
          currency: currency,
          storageAmountMb: plan.amount_mb
        })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Failed to initiate payment: " + data.error);
      }
    } catch (error) {
      console.error("Storage purchase failed", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const usagePercent = (user.storage_used_mb / user.storage_limit_mb) * 100;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Cloud Storage</h2>
          <p className="text-zinc-500">Upgrade your storage with Google Play rates + ₹80 platform fee.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <select 
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-zinc-100 border-none rounded-xl py-2 pl-9 pr-8 text-xs font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none appearance-none cursor-pointer"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-6 h-6" /></button>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-sm border border-zinc-100">
        <div className="flex justify-between items-end mb-4">
          <div>
            <p className="text-sm text-zinc-500 uppercase font-bold tracking-wider">Current Usage</p>
            <h3 className="text-4xl font-bold">
              {user.storage_used_mb < 1024 
                ? `${Math.round(user.storage_used_mb)} MB` 
                : `${(user.storage_used_mb / 1024).toFixed(2)} GB`} 
              <span className="text-zinc-300 text-2xl"> / {user.storage_limit_mb < 102400 ? `${user.storage_limit_mb} MB` : `${user.storage_limit_mb / 1024} GB`}</span>
            </h3>
          </div>
          <p className="text-emerald-600 font-bold">{Math.round(usagePercent)}% used</p>
        </div>
        <div className="w-full bg-zinc-100 h-4 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all ${usagePercent > 90 ? 'bg-red-500' : usagePercent > 70 ? 'bg-amber-500' : 'bg-emerald-600'}`}
            style={{ width: `${Math.min(100, usagePercent)}%` }}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((pkg) => {
          const PLATFORM_FEE = currency === 'INR' ? 80 : currency === 'USD' ? 0.99 : currency === 'EUR' ? 0.89 : 0.79;
          const basePrice = currency === 'INR' ? pkg.base_price : pkg.usd_price;
          const finalPrice = basePrice + PLATFORM_FEE;
          const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '£';

          return (
            <div key={pkg.id} className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm flex flex-col items-center text-center relative overflow-hidden group">
              <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl">
                GOOGLE PLAY RATES
              </div>
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
                <Layout className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold mb-1">{pkg.label}</h4>
              <p className="text-3xl font-bold text-emerald-600 mb-2">
                {symbol}{currency === 'INR' ? finalPrice : finalPrice.toFixed(2)}
              </p>
              <p className="text-[10px] text-zinc-400 mb-6 uppercase tracking-widest font-bold">
                {symbol}{currency === 'INR' ? pkg.base_price : pkg.usd_price} + {symbol}{PLATFORM_FEE} Fee
              </p>
              
              <div className="space-y-3 mb-8 w-full">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <CreditCard className="w-3 h-3" /> UPI, Cards, Net Banking
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Globe className="w-3 h-3" /> Global Payment Support
                </div>
              </div>

              <button 
                onClick={() => handleBuyStorage(pkg)}
                disabled={loading}
                className="w-full bg-zinc-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>Buy with Stripe</>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="bg-emerald-50 rounded-2xl p-6 flex items-start gap-4">
        <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h5 className="font-bold text-emerald-900">Secure Payments</h5>
          <p className="text-sm text-emerald-700/70">All payments are processed securely via Stripe. We support UPI (India), Credit/Debit Cards, and international payment methods based on your location.</p>
        </div>
      </div>
    </motion.div>
  );
}

function OfflineLibraryView({ user, items, onBack, onRead }: { user: User, items: ContentItem[], onBack: () => void, onRead: (item: ContentItem) => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">Offline Library</h2>
        <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-6 h-6" /></button>
      </div>

      {user.is_premium === 0 && <AdBanner />}

      {items.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-zinc-200">
          <Download className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <p className="text-zinc-500">No offline content yet. Download books to read them offline!</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {items.map((item, index) => (
              <React.Fragment key={item.id}>
                <motion.div 
                  whileHover={{ y: -5 }}
                  className="group cursor-pointer"
                  onClick={() => onRead(item)}
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden bg-zinc-200 shadow-md mb-3 relative">
                    <img 
                      src={item.thumbnail_url} 
                      alt={item.title} 
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <h3 className="font-bold text-sm line-clamp-2 group-hover:text-emerald-600 transition-colors">{item.title}</h3>
                  <p className="text-xs text-zinc-500 mt-1">{item.author}</p>
                </motion.div>
                {user.is_premium === 0 && (index + 1) % 4 === 0 && (
                  <div className="col-span-full py-4">
                    <NativeAd />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
          {user.is_premium === 0 && items.length > 4 && <AdBanner />}
        </div>
      )}
    </motion.div>
  );
}

function SubscriptionView({ user, onUpdate, onBack }: { user: User, onUpdate: (u: User) => void, onBack: () => void }) {
  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState('INR');

  const handleSubscribe = async (plan: string, isTrial: boolean = false) => {
    if (plan === 'free' || isTrial) {
      // Direct update for free or trial
      setLoading(true);
      try {
        const res = await fetch(`/api/user/${user.id}/subscription`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: isTrial ? 'monthly' : plan, is_trial: isTrial })
        });
        const data = await res.json();
        if (res.ok) {
          onUpdate(data.user);
          toast.success(isTrial ? "7-Day Free Trial activated!" : `Successfully updated to ${plan} plan!`);
          if (isTrial) onBack();
        }
      } catch (error) {
        console.error("Subscription update failed", error);
        toast.error("Failed to update subscription.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Paid plans go through checkout
    setLoading(true);
    const baseAmount = plan === 'monthly' ? 199 : 1999;
    // Simple conversion for demo purposes
    const rate = currency === 'INR' ? 1 : currency === 'USD' ? 0.012 : currency === 'EUR' ? 0.011 : 0.0095;
    const amount = baseAmount * rate;

    try {
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          type: 'subscription',
          planId: plan,
          amount: amount,
          currency: currency
        })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Failed to initiate payment: " + data.error);
      }
    } catch (error) {
      console.error("Subscription payment failed", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">Manage Subscription</h2>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <select 
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-zinc-100 border-none rounded-xl py-2 pl-9 pr-8 text-xs font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none appearance-none cursor-pointer"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-6 h-6" /></button>
        </div>
      </div>

      {/* Current Status */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-zinc-100 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${user.is_premium ? 'bg-amber-100 text-amber-600' : 'bg-zinc-100 text-zinc-400'}`}>
            <Star className={`w-8 h-8 ${user.is_premium ? 'fill-current' : ''}`} />
          </div>
          <div>
            <p className="text-sm text-zinc-500 uppercase tracking-wider font-bold">Current Plan</p>
            <h3 className="text-2xl font-bold capitalize">{user.subscription_plan} Plan</h3>
            {user.subscription_expiry && (
              <p className="text-sm text-zinc-500 mt-1">
                Renews on {new Date(user.subscription_expiry).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
        {user.is_premium === 1 && (
          <button 
            onClick={() => handleSubscribe('free')}
            className="text-red-600 font-bold hover:underline"
            disabled={loading}
          >
            Cancel Subscription
          </button>
        )}
      </div>

      {/* Plans */}
      <div className="grid md:grid-cols-3 gap-6">
        <PlanCard 
          title="Free" 
          price="$0" 
          features={["Standard library access", "Ads included", "Online reading only"]}
          isActive={user.subscription_plan === 'free'}
          onSelect={() => handleSubscribe('free')}
          loading={loading}
        />
        <PlanCard 
          title="Monthly" 
          price="$9.99" 
          period="/mo"
          features={["Ad-free experience", "Offline downloads", "Premium-only content", "Cancel anytime"]}
          isActive={user.subscription_plan === 'monthly'}
          onSelect={() => handleSubscribe('monthly')}
          onTrial={() => handleSubscribe('monthly', true)}
          highlight
          loading={loading}
          showTrial
        />
        <PlanCard 
          title="Yearly" 
          price="$89.99" 
          period="/yr"
          features={["All Monthly features", "Save 25% annually", "Priority support", "Early access to new features"]}
          isActive={user.subscription_plan === 'yearly'}
          onSelect={() => handleSubscribe('yearly')}
          loading={loading}
        />
      </div>
    </motion.div>
  );
}

function PlanCard({ title, price, period = '', features, isActive, onSelect, onTrial, highlight = false, loading = false, showTrial = false }: any) {
  return (
    <div className={`rounded-3xl p-8 flex flex-col h-full transition-all ${highlight ? 'bg-zinc-900 text-white shadow-xl scale-105' : 'bg-white text-zinc-900 border border-zinc-100 shadow-sm'}`}>
      <div className="mb-8">
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold">{price}</span>
          <span className={highlight ? 'text-zinc-400' : 'text-zinc-500'}>{period}</span>
        </div>
        {showTrial && !isActive && (
          <div className="mt-2 inline-block bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
            7-Day Free Trial
          </div>
        )}
      </div>
      
      <ul className="space-y-4 mb-8 flex-1">
        {features.map((f: string) => (
          <li key={f} className="flex items-start gap-3 text-sm">
            <div className={`mt-1 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${highlight ? 'bg-emerald-500' : 'bg-emerald-100'}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${highlight ? 'bg-white' : 'bg-emerald-600'}`} />
            </div>
            <span className={highlight ? 'text-zinc-300' : 'text-zinc-600'}>{f}</span>
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        <button 
          onClick={onSelect}
          disabled={isActive || loading}
          className={`w-full py-3 rounded-xl font-bold transition-all ${
            isActive 
              ? 'bg-zinc-100 text-zinc-400 cursor-default' 
              : highlight 
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                : 'bg-zinc-900 hover:bg-black text-white'
          }`}
        >
          {isActive ? 'Current Plan' : 'Select Plan'}
        </button>
        
        {showTrial && !isActive && (
          <button 
            onClick={onTrial}
            disabled={loading}
            className="w-full py-2 text-emerald-500 text-sm font-bold hover:underline"
          >
            Start Free Trial
          </button>
        )}
      </div>
    </div>
  );
}

function ContentRow({ title, items, onSelect, isPremium }: { title: string, items: ContentItem[], onSelect: (item: ContentItem) => void, isPremium: boolean }) {
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-end">
        <h2 className="text-2xl font-bold text-zinc-900">{title}</h2>
        <button className="text-emerald-600 text-sm font-semibold hover:underline flex items-center gap-1">
          View All <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
        {items.map((item, idx) => (
          <React.Fragment key={item.id}>
            <motion.div 
              whileHover={{ y: -5 }}
              className="group cursor-pointer"
              onClick={() => onSelect(item)}
            >
              <div className="aspect-[2/3] rounded-xl overflow-hidden bg-zinc-200 shadow-md mb-3 relative">
                <img 
                  src={item.thumbnail_url} 
                  alt={item.title} 
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                {item.is_premium_only && (
                  <div className="absolute top-2 right-2 bg-amber-400 text-amber-900 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-lg">
                    <Star className="w-2 h-2 fill-current" /> PREMIUM
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button className="bg-white text-zinc-900 px-4 py-2 rounded-full text-xs font-bold shadow-lg">
                    Quick View
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-sm line-clamp-2 group-hover:text-emerald-600 transition-colors">{item.title}</h3>
              <p className="text-xs text-zinc-500 mt-1">{item.author}</p>
            </motion.div>
            {!isPremium && (idx + 1) % 4 === 0 && (
              <div className="col-span-full">
                <NativeAd />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}

function ContentDetail({ item, onBack, onRead, onDownload, isPremium }: { item: ContentItem, onBack: () => void, onRead: () => void, onDownload: () => void, isPremium: boolean }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto"
    >
      <button onClick={onBack} className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Library
      </button>

      <div className="grid md:grid-cols-[300px_1fr] gap-12">
        <div className="space-y-6">
          <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl bg-zinc-200">
            <img 
              src={item.thumbnail_url} 
              alt={item.title} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex gap-4">
            <button className="flex-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
              <Bookmark className="w-4 h-4" /> Save
            </button>
            <button className="flex-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                {item.type}
              </span>
              <span className="text-zinc-400 text-sm">•</span>
              <span className="text-zinc-500 text-sm">{item.category}</span>
            </div>
            <h1 className="text-4xl font-bold mb-2">{item.title}</h1>
            <p className="text-xl text-zinc-600">By {item.author}</p>
          </div>

          <div className="flex flex-wrap gap-4">
            <button 
              onClick={onRead}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-full font-bold text-lg shadow-xl shadow-emerald-600/20 transition-all active:scale-95"
            >
              Read Now
            </button>
            <button 
              onClick={onDownload}
              className="bg-white border-2 border-zinc-200 hover:border-zinc-300 text-zinc-900 px-10 py-4 rounded-full font-bold text-lg flex items-center gap-2 transition-all"
            >
              <Download className="w-5 h-5" /> Download
            </button>
          </div>

          <div className="prose prose-zinc">
            <h3 className="text-lg font-bold mb-2">Description</h3>
            <p className="text-zinc-600 leading-relaxed">
              {item.description || "No description available for this content."}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-8 py-8 border-y border-zinc-200">
            <div className="text-center">
              <p className="text-2xl font-bold">4.8</p>
              <p className="text-xs text-zinc-500 uppercase tracking-widest mt-1">Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">324</p>
              <p className="text-xs text-zinc-500 uppercase tracking-widest mt-1">Pages</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">12k</p>
              <p className="text-xs text-zinc-500 uppercase tracking-widest mt-1">Reads</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ReaderView({ item, onBack }: { item: ContentItem, onBack: () => void }) {
  const [fontSize, setFontSize] = useState(18);
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark'>('light');

  const themeStyles = {
    light: "bg-white text-zinc-900",
    sepia: "bg-[#F4ECD8] text-[#5B4636]",
    dark: "bg-zinc-900 text-zinc-300"
  };

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col">
      <div className="h-16 border-b border-zinc-200 flex items-center justify-between px-6 bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h2 className="font-bold truncate max-w-[200px] sm:max-w-md">{item.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setFontSize(s => Math.max(12, s - 2))} className="p-2 hover:bg-zinc-100 rounded-lg text-sm font-bold">A-</button>
          <button onClick={() => setFontSize(s => Math.min(32, s + 2))} className="p-2 hover:bg-zinc-100 rounded-lg text-sm font-bold">A+</button>
          <div className="h-6 w-px bg-zinc-200 mx-2" />
          <button onClick={() => setTheme('light')} className="w-6 h-6 rounded-full bg-white border border-zinc-300" />
          <button onClick={() => setTheme('sepia')} className="w-6 h-6 rounded-full bg-[#F4ECD8] border border-[#D3C6A6]" />
          <button onClick={() => setTheme('dark')} className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-700" />
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto p-6 sm:p-12 ${themeStyles[theme]} transition-colors duration-300`}>
        <div className="max-w-2xl mx-auto space-y-8" style={{ fontSize: `${fontSize}px` }}>
          <h1 className="text-3xl font-bold mb-12 text-center">{item.title}</h1>
          <p className="leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </p>
          <p className="leading-relaxed">
            Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
          </p>
          <p className="leading-relaxed">
            Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.
          </p>
          <p className="leading-relaxed">
            Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.
          </p>
          <div className="h-32" /> {/* Spacer */}
        </div>
      </div>

      {item.type === 'audiobook' && (
        <div className="h-24 bg-white border-t border-zinc-200 flex items-center justify-center px-6 shrink-0">
          <div className="flex items-center gap-8">
            <button className="p-2 text-zinc-400 hover:text-zinc-900"><SkipBack className="w-6 h-6" /></button>
            <button className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
              <Play className="w-6 h-6 fill-current" />
            </button>
            <button className="p-2 text-zinc-400 hover:text-zinc-900"><SkipForward className="w-6 h-6" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function UploadView({ user, categories, setShowAddCategoryModal, onSuccess, onBack }: { user: User, categories: string[], setShowAddCategoryModal: (show: boolean) => void, onSuccess: () => void, onBack: () => void }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    type: 'document',
    category: categories[0] || '',
    description: '',
    is_premium_only: false
  });

  useEffect(() => {
    if (categories.length > 0 && !categories.includes(formData.category)) {
      setFormData(prev => ({ ...prev, category: categories[categories.length - 1] }));
    }
  }, [categories]);

  const handleSuggestCategory = async () => {
    if (!formData.title || !formData.description) {
      toast.error("Please enter title and description first");
      return;
    }

    setIsCategorizing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Categorize this book based on its title: "${formData.title}" and description: "${formData.description}". Choose the best category from: ${categories.join(', ')}. Return only the category name.`
      });
      const category = response.text?.trim();
      if (category && categories.includes(category)) {
        setFormData(prev => ({ ...prev, category }));
        toast.success(`AI suggested: ${category}`);
      }
    } catch (error) {
      console.error("AI categorization failed", error);
      toast.error("AI categorization failed. Please select a category manually.");
    } finally {
      setIsCategorizing(false);
    }
  };

  const checkDuplicateWithAI = async (title: string, author: string) => {
    setIsCheckingDuplicate(true);
    try {
      // First fetch existing content to give AI context
      const res = await fetch('/api/content');
      const existingContent = await res.json();
      
      // 1. Local Exact Match Check
      const exactMatch = existingContent.find((c: any) => 
        c.title.toLowerCase().trim() === title.toLowerCase().trim() && 
        c.author.toLowerCase().trim() === author.toLowerCase().trim()
      );

      if (exactMatch) {
        const confirm = window.confirm(`A book with the exact same title ("${title}") and author ("${author}") already exists. Are you sure you want to upload a duplicate?`);
        return confirm;
      }

      // 2. AI Fuzzy Match Check
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `I am trying to upload a book titled "${title}" by "${author}". 
        Here is a list of existing books in the library: ${JSON.stringify(existingContent.map((c: any) => ({ title: c.title, author: c.author })))}. 
        Does this book already exist in the library (consider similar titles or common misspellings)? 
        If it exists, respond with "DUPLICATE: [Reason]". 
        If it is unique, respond with "UNIQUE".`
      });
      
      const result = response.text?.trim().toUpperCase();
      if (result?.startsWith("DUPLICATE")) {
        const confirm = window.confirm(`AI detected a potential duplicate: ${response.text}. Do you still want to upload?`);
        return confirm;
      }
      return true;
    } catch (error) {
      console.error("AI duplicate check failed", error);
      // Proceed if AI fails, but maybe notify user
      toast.info("AI duplicate check skipped due to a temporary error.");
      return true; 
    } finally {
      setIsCheckingDuplicate(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a file to upload");
      return;
    }

    const isUnique = await checkDuplicateWithAI(formData.title, formData.author);
    if (!isUnique) return;

    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 95) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    let responseOk = false;
    try {
      const res = await fetch('/api/content/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          user_id: user.id,
          file_size_mb: selectedFile.size / (1024 * 1024)
        })
      });

      if (res.ok) {
        responseOk = true;
        setUploadProgress(100);
        setTimeout(() => {
          toast.success("Document uploaded successfully!");
          onSuccess();
        }, 500);
      } else {
        const error = await res.json();
        toast.error(error.error || "Upload failed");
      }
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      clearInterval(progressInterval);
      if (!responseOk) setIsUploading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl border border-zinc-100 p-8"
    >
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold">Upload Content</h2>
        <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-5 h-5" /></button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {isUploading && (
          <div className="space-y-2 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
            <div className="flex justify-between items-center text-xs font-bold text-emerald-700 uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                {uploadProgress < 100 ? 'Uploading Document...' : 'Upload Complete!'}
              </span>
              <span>{Math.round(uploadProgress)}%</span>
            </div>
            <div className="w-full bg-emerald-100 h-2 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-emerald-600"
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                transition={{ type: "spring", bounce: 0, duration: 0.5 }}
              />
            </div>
            <p className="text-[10px] text-emerald-600/70 italic">Processing metadata and securing your file...</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-zinc-600 mb-1">Title</label>
            <input 
              name="title" 
              required 
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 mb-1">Author</label>
            <input 
              name="author" 
              required 
              value={formData.author}
              onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-zinc-600 mb-1">Type</label>
            <select 
              name="type" 
              value={formData.type}
              onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="document">Document</option>
              <option value="ebook">eBook</option>
              <option value="audiobook">Audiobook</option>
              <option value="magazine">Magazine</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-600">Category</label>
              <button 
                type="button" 
                onClick={() => setShowAddCategoryModal(true)}
                className="text-[10px] text-emerald-600 font-bold hover:underline"
              >
                + Add New
              </button>
            </div>
            <select 
              name="category" 
              value={formData.category}
              onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-medium text-zinc-600">Description</label>
            <button 
              type="button" 
              onClick={handleSuggestCategory}
              disabled={isCategorizing}
              className="text-xs text-emerald-600 font-bold flex items-center gap-1 hover:underline"
            >
              <Sparkles className="w-3 h-3" />
              {isCategorizing ? 'Categorizing...' : 'Suggest Category with AI'}
            </button>
          </div>
          <textarea 
            name="description" 
            rows={4} 
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" 
          />
        </div>

        <div className="flex items-center gap-2">
          <input 
            type="checkbox" 
            name="is_premium_only" 
            id="premium" 
            checked={formData.is_premium_only}
            onChange={(e) => setFormData(prev => ({ ...prev, is_premium_only: e.target.checked }))}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500" 
          />
          <label htmlFor="premium" className="text-sm text-zinc-600">Premium Only</label>
        </div>

        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-zinc-200 rounded-2xl p-12 text-center hover:border-emerald-500 transition-colors cursor-pointer group"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
          <Upload className="w-12 h-12 text-zinc-300 mx-auto mb-4 group-hover:text-emerald-500 transition-colors" />
          {selectedFile ? (
            <div>
              <p className="text-emerald-600 font-bold">{selectedFile.name}</p>
              <p className="text-xs text-zinc-400 mt-1">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
          ) : (
            <>
              <p className="text-zinc-500">Drag and drop your file here, or <span className="text-emerald-600 font-bold">browse</span></p>
              <p className="text-xs text-zinc-400 mt-2">PDF, EPUB, MP3, DOCX up to 100MB</p>
            </>
          )}
        </div>

        <button 
          type="submit" 
          disabled={isUploading}
          className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-emerald-700 transition-all disabled:opacity-50"
        >
          {isUploading ? "Uploading..." : "Publish Content"}
        </button>
      </form>
    </motion.div>
  );
}

function ImageEditView({ onBack }: { onBack: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!image || !prompt) return;
    setIsProcessing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const base64Data = image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'image/png' } },
            { text: prompt }
          ]
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setResultImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error("AI Edit failed", error);
      toast.error("Failed to process image. Make sure your prompt is clear.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-zinc-100 p-8"
    >
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">AI Image Editor</h2>
            <p className="text-sm text-zinc-500">Powered by Gemini 2.5 Flash Image</p>
          </div>
        </div>
        <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-5 h-5" /></button>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="aspect-square rounded-2xl border-2 border-dashed border-zinc-200 overflow-hidden relative group">
            {image ? (
              <img src={image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <ImageIcon className="w-12 h-12 text-zinc-300 mb-4" />
                <p className="text-zinc-500 text-sm">Upload an image to start editing</p>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
              </div>
            )}
            {image && (
              <button 
                onClick={() => setImage(null)}
                className="absolute top-2 right-2 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-700">What would you like to change?</label>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., 'Add a retro filter', 'Make the background a sunset', 'Remove the person'"
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none min-h-[100px]"
            />
            <button 
              onClick={handleEdit}
              disabled={!image || !prompt || isProcessing}
              className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-lg shadow-emerald-600/20"
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Edit
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="aspect-square rounded-2xl bg-zinc-50 border border-zinc-200 overflow-hidden flex items-center justify-center relative">
            {resultImage ? (
              <img src={resultImage} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-zinc-300">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <p className="text-zinc-400 text-sm">Your AI-edited image will appear here</p>
              </div>
            )}
          </div>
          {resultImage && (
            <button className="w-full bg-zinc-900 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all">
              <Download className="w-5 h-5" />
              Download Result
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ProfileView({ user, onBack, content, setDownloadPendingItem, setIsWatchingAds, setView }: { 
  user: User, 
  onBack: () => void,
  content: ContentItem[],
  setDownloadPendingItem: (item: ContentItem | null) => void,
  setIsWatchingAds: (watching: boolean) => void,
  setView: (view: any) => void
}) {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCard, setShowAddCard] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'billing' | 'preferences' | 'debug'>('profile');

  useEffect(() => {
    if (activeTab === 'billing') {
      fetchPaymentMethods();
    }
  }, [activeTab]);

  const fetchPaymentMethods = async () => {
    try {
      const res = await fetch(`/api/user/${user.id}/payment-methods`);
      const data = await res.json();
      setPaymentMethods(data);
    } catch (error) {
      console.error("Failed to fetch payment methods", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const type = formData.get('type') as string;
    
    let payload: any = { type, is_default: paymentMethods.length === 0 };

    if (type === 'card') {
      const cardNumber = formData.get('cardNumber') as string;
      const expiry = formData.get('expiry') as string;
      const [month, year] = expiry.split('/').map(s => parseInt(s.trim()));
      payload = {
        ...payload,
        brand: cardNumber.startsWith('4') ? 'Visa' : cardNumber.startsWith('5') ? 'Mastercard' : 'Card',
        last4: cardNumber.slice(-4),
        exp_month: month,
        exp_year: 2000 + year
      };
    } else if (type === 'upi') {
      const upiId = formData.get('upiId') as string;
      payload = {
        ...payload,
        brand: 'UPI',
        last4: upiId
      };
    } else if (type === 'netbanking') {
      const bank = formData.get('bank') as string;
      payload = {
        ...payload,
        brand: 'Net Banking',
        last4: bank
      };
    }

    try {
      const res = await fetch(`/api/user/${user.id}/payment-methods`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Payment method added!");
        setShowAddCard(false);
        fetchPaymentMethods();
      }
    } catch (error) {
      toast.error("Failed to add payment method");
    }
  };

  const handleDeleteMethod = async (id: number) => {
    if (!confirm("Remove this payment method?")) return;
    try {
      const res = await fetch(`/api/user/${user.id}/payment-methods/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success("Payment method removed");
        fetchPaymentMethods();
      }
    } catch (error) {
      toast.error("Failed to remove payment method");
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      const res = await fetch(`/api/user/${user.id}/payment-methods/${id}/default`, {
        method: 'PUT'
      });
      if (res.ok) {
        toast.success("Default payment method updated");
        fetchPaymentMethods();
      }
    } catch (error) {
      toast.error("Failed to update default method");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">Account Settings</h2>
        <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-6 h-6" /></button>
      </div>

      <div className="grid md:grid-cols-[250px_1fr] gap-8">
        <div className="space-y-1">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-all ${activeTab === 'profile' ? 'bg-emerald-50 text-emerald-600' : 'text-zinc-500 hover:bg-zinc-50'}`}
          >
            <User className="w-5 h-5" /> Profile
          </button>
          <button 
            onClick={() => setActiveTab('billing')}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-all ${activeTab === 'billing' ? 'bg-emerald-50 text-emerald-600' : 'text-zinc-500 hover:bg-zinc-50'}`}
          >
            <CreditCard className="w-5 h-5" /> Billing
          </button>
          <button 
            onClick={() => setActiveTab('preferences')}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-all ${activeTab === 'preferences' ? 'bg-emerald-50 text-emerald-600' : 'text-zinc-500 hover:bg-zinc-50'}`}
          >
            <Settings className="w-5 h-5" /> Preferences
          </button>
          <button 
            onClick={() => setActiveTab('debug')}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-all ${activeTab === 'debug' ? 'bg-emerald-50 text-emerald-600' : 'text-zinc-500 hover:bg-zinc-50'}`}
          >
            <Sparkles className="w-5 h-5" /> Debug & Ads
          </button>
        </div>

        <div className="space-y-8">
          {activeTab === 'profile' && (
            <div className="space-y-8">
              <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm">
                <h3 className="text-xl font-bold mb-6">Personal Information</h3>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Full Name</label>
                      <p className="text-zinc-900 font-medium">{user.name}</p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Email Address</label>
                      <p className="text-zinc-900 font-medium">{user.email}</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm">
                <h3 className="text-xl font-bold mb-6">Account Statistics</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600">
                        <Upload className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Uploads</span>
                    </div>
                    <p className="text-2xl font-bold text-zinc-900">{user.upload_count}</p>
                    <p className="text-[10px] text-zinc-500 mt-1">Total items uploaded</p>
                  </div>

                  <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600">
                        <Download className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Free Downloads</span>
                    </div>
                    <p className="text-2xl font-bold text-zinc-900">{user.free_downloads_available}</p>
                    <p className="text-[10px] text-zinc-500 mt-1">Available credits</p>
                  </div>

                  <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100 relative group">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                        <Layout className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Storage</span>
                    </div>
                    <p className="text-2xl font-bold text-zinc-900">
                      {Math.round(user.storage_used_mb)} <span className="text-sm text-zinc-400 font-normal">/ {user.storage_limit_mb} MB</span>
                    </p>
                    <div className="w-full bg-zinc-200 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full" 
                        style={{ width: `${Math.min(100, (user.storage_used_mb / user.storage_limit_mb) * 100)}%` }}
                      />
                    </div>
                    <button 
                      onClick={() => setView('storage')}
                      className="mt-4 w-full py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                    >
                      <Plus className="w-3 h-3" /> Upgrade Storage
                    </button>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm">
                <h3 className="text-xl font-bold mb-6">Quick Links</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    onClick={() => setView('my-library')}
                    className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 hover:bg-zinc-50 hover:border-emerald-200 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                        <Book className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-zinc-900">My Library</p>
                        <p className="text-xs text-zinc-500">View your uploaded and saved content</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-emerald-600 transition-colors" />
                  </button>

                  <button 
                    onClick={() => setView('storage')}
                    className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 hover:bg-zinc-50 hover:border-blue-200 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors">
                        <Layout className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-zinc-900">Cloud Storage</p>
                        <p className="text-xs text-zinc-500">Manage and upgrade your storage</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-blue-600 transition-colors" />
                  </button>
                </div>
              </section>

              {user.is_premium === 0 && (
                <div className="pt-4">
                  <NativeAd />
                </div>
              )}
            </div>
          )}

          {activeTab === 'billing' && (
            <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Payment Methods</h3>
                <button 
                  onClick={() => setShowAddCard(true)}
                  className="text-emerald-600 text-sm font-bold hover:underline flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add New
                </button>
              </div>

              {loading ? (
                <div className="py-8 flex justify-center"><div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>
              ) : paymentMethods.length === 0 ? (
                <div className="py-8 text-center border-2 border-dashed border-zinc-100 rounded-2xl">
                  <CreditCard className="w-8 h-8 text-zinc-200 mx-auto mb-2" />
                  <p className="text-sm text-zinc-400">No payment methods saved</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentMethods.map(method => (
                    <div key={method.id} className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-8 bg-zinc-900 rounded flex items-center justify-center text-white text-[10px] font-bold">
                          {method.type === 'card' ? method.brand.toUpperCase() : method.type.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-900">
                            {method.type === 'card' ? `•••• •••• •••• ${method.last4}` : method.last4}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {method.type === 'card' ? `Expires ${method.exp_month}/${method.exp_year}` : `Linked ${method.brand}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {method.is_default === 1 ? (
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">Default</span>
                        ) : (
                          <button 
                            onClick={() => handleSetDefault(method.id)}
                            className="text-[10px] font-bold text-zinc-400 hover:text-emerald-600 uppercase tracking-wider"
                          >
                            Set Default
                          </button>
                        )}
                        <button 
                          onClick={() => handleDeleteMethod(method.id)}
                          className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-12">
                <h3 className="text-xl font-bold mb-6">Transaction History</h3>
                <TransactionHistory userId={user.id} />
              </div>
            </section>
          )}

          {activeTab === 'preferences' && (
            <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm">
              <h3 className="text-xl font-bold mb-6">Preferences</h3>
              <p className="text-zinc-500 text-sm">Manage your account preferences and notification settings.</p>
              <div className="mt-8 py-20 text-center border-2 border-dashed border-zinc-100 rounded-2xl">
                <Settings className="w-8 h-8 text-zinc-200 mx-auto mb-2" />
                <p className="text-sm text-zinc-400">Preferences settings coming soon</p>
              </div>
            </section>
          )}

          {activeTab === 'debug' && (
            <section className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm space-y-8">
              <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100">
                <h3 className="font-bold text-zinc-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" /> User Status Debug
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-white rounded-xl border border-zinc-100">
                    <p className="text-zinc-500 text-[10px] uppercase font-bold">Premium Status</p>
                    <p className="font-bold">{user.is_premium === 1 ? 'PREMIUM' : 'FREE'}</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-zinc-100">
                    <p className="text-zinc-500 text-[10px] uppercase font-bold">Storage Limit</p>
                    <p className="font-bold">{user.storage_limit_mb} MB</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-zinc-500 italic">Note: Ads are only shown to FREE users. If you are PREMIUM, you won't see ads in the library.</p>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-zinc-900">Ad Component Preview</h3>
                <div className="space-y-6">
                  <div>
                    <p className="text-xs font-bold text-zinc-400 uppercase mb-2">Banner Ad (Randomized)</p>
                    <AdBanner />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-400 uppercase mb-2">Native Ad (Randomized)</p>
                    <NativeAd />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-400 uppercase mb-2">Interstitial Ad (Test)</p>
                    <button 
                      onClick={() => {
                        setDownloadPendingItem(content[0]); // Just for test
                        setIsWatchingAds(true);
                      }}
                      className="bg-zinc-900 text-white px-6 py-2 rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all"
                    >
                      Show Interstitial Ad
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showAddCard && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Add Payment Method</h3>
                <button onClick={() => setShowAddCard(false)} className="p-2 hover:bg-zinc-100 rounded-full"><X className="w-5 h-5" /></button>
              </div>
              <AddPaymentForm onSubmit={handleAddPaymentMethod} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function AddPaymentForm({ onSubmit }: { onSubmit: (e: React.FormEvent) => void }) {
  const [type, setType] = useState('card');

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex gap-2 p-1 bg-zinc-100 rounded-2xl mb-6">
        <button 
          type="button"
          onClick={() => setType('card')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${type === 'card' ? 'bg-white shadow-sm text-emerald-600' : 'text-zinc-500'}`}
        >
          Card
        </button>
        <button 
          type="button"
          onClick={() => setType('upi')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${type === 'upi' ? 'bg-white shadow-sm text-emerald-600' : 'text-zinc-500'}`}
        >
          UPI
        </button>
        <button 
          type="button"
          onClick={() => setType('netbanking')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${type === 'netbanking' ? 'bg-white shadow-sm text-emerald-600' : 'text-zinc-500'}`}
        >
          Net Banking
        </button>
      </div>

      <input type="hidden" name="type" value={type} />

      {type === 'card' && (
        <>
          <div>
            <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Card Number</label>
            <input name="cardNumber" required placeholder="4242 4242 4242 4242" className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Expiry (MM/YY)</label>
              <input name="expiry" required placeholder="12/28" className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">CVV</label>
              <input name="cvv" required placeholder="•••" className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>
        </>
      )}

      {type === 'upi' && (
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">UPI ID</label>
          <input name="upiId" required placeholder="user@okaxis" className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>
      )}

      {type === 'netbanking' && (
        <div>
          <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Select Bank</label>
          <select name="bank" required className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none">
            <option value="HDFC Bank">HDFC Bank</option>
            <option value="SBI">SBI</option>
            <option value="ICICI Bank">ICICI Bank</option>
            <option value="Axis Bank">Axis Bank</option>
          </select>
        </div>
      )}

      <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all mt-4">
        Save Payment Method
      </button>
    </form>
  );
}

function TransactionHistory({ userId }: { userId: string }) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/user/${userId}/transactions`)
      .then(res => res.json())
      .then(data => {
        setTransactions(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [userId]);

  if (loading) return <div className="py-8 flex justify-center"><div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>;

  if (transactions.length === 0) return (
    <div className="py-8 text-center border-2 border-dashed border-zinc-100 rounded-2xl">
      <p className="text-sm text-zinc-400">No transaction history found</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {transactions.map(tx => (
        <div key={tx.id} className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 hover:bg-zinc-50 transition-colors">
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.status === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
              {tx.status === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900">{tx.description}</p>
              <p className="text-xs text-zinc-500">{new Date(tx.created_at).toLocaleDateString()} • {tx.payment_mode?.toUpperCase()}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-zinc-900">{tx.currency} {tx.amount}</p>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${tx.status === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>{tx.status}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
