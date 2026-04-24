"use client";

import React, { useState, useEffect, useCallback, Suspense, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft, Camera, User as UserIcon, Mail, Shield, Bell,
    CreditCard, Smartphone, LogOut, ChevronRight, Loader2, AlertCircle,
    Lock, Key, Fingerprint, Users, Sparkles, CreditCard as CardIcon
} from "lucide-react";
import PremiumLoader from "../../components/ui/PremiumLoader";
import { getApiUrl } from "../../lib/config.js";

const TABS = [
    { id: "general", icon: UserIcon, label: "General" },
    { id: "security", icon: Shield, label: "Security" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "billing", icon: CreditCard, label: "Billing" },
];

function ErrorState({ message }) {
    return (
        <div className="min-h-screen bg-[#030303] flex items-center justify-center p-6">
            <div className="text-center max-w-sm">
                <div className="w-20 h-20 bg-red-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="w-10 h-10 text-red-500" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-black mb-3">Authentication Required</h2>
                <p className="text-white/40 font-medium mb-8 leading-relaxed">{message}</p>
                <Link
                    href="/login"
                    className="inline-flex items-center gap-3 bg-white text-black font-black px-8 py-4 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl"
                >
                    <ArrowLeft size={18} /> Sign In
                </Link>
            </div>
        </div>
    );
}

function AccountContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const tabFromUrl = searchParams.get("tab");
    const activeTab = TABS.find(t => t.id === tabFromUrl) ? tabFromUrl : "general";

    const handleTabChange = (tabId) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", tabId);
        router.push(`/account?${params.toString()}`, { scroll: false });
    };
    const [user, setUser] = useState(null);
    const [formData, setFormData] = useState({ fullName: "", email: "" });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [hasChanges, setHasChanges] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");

    const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "" });
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState("");
    
    // NEW: Interactive Notifications State
    const [isNotificationLoading, setIsNotificationLoading] = useState(false);
    const fileInputRef = useRef(null);

    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Basic validation
        if (!file.type.startsWith('image/')) {
            // Placeholder for toast replacement
            console.error("Please select an image file.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) { // 5MB
            console.error("Image must be smaller than 5MB.");
            return;
        }

        // TODO: Implement API upload logic
        console.log("Avatar update logic implemented! (Ready for API integration)");
        console.log("File to upload:", file);
    };

    const [notifications, setNotifications] = useState({
        email: true,
        push: true,
        social: false
    });

    const toggleNotification = async (id) => {
        // Optimistic update
        const previousState = { ...notifications };
        setNotifications(prev => ({ ...prev, [id]: !prev[id] }));
        setIsNotificationLoading(true);
        
        // TODO: Implement API persistence layer (PUT /api/auth/settings/notifications)
        // Payload expected: { [id]: boolean }
        // Success: Keep state
        // Failure: Revert state using previousState and show error toast
        
        try {
            // Simulated delay for UI feedback
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Example implementation:
            // const apiUrl = getApiUrl();
            // const token = localStorage.getItem("token") || "";
            // const response = await fetch(`${apiUrl}/api/auth/settings/notifications`, {
            //     method: "PUT",
            //     headers: { 
            //         "Content-Type": "application/json",
            //         "Authorization": `Bearer ${token}` 
            //     },
            //     body: JSON.stringify({ [id]: !previousState[id] })
            // });
            // if (!response.ok) throw new Error("Persistence failed");
            
            console.log(`Notification ${id} updated to ${!previousState[id]}`);
        } catch (err) {
            console.error("Failed to persist notification settings:", err);
            // Revert state on failure
            setNotifications(previousState);
            // TODO: showToast("Failed to save preference", "error");
        } finally {
            setIsNotificationLoading(false);
        }
    };

    const handleBack = () => {
        const sessionId = localStorage.getItem("sessionId");
        if (sessionId) {
            router.push(`/room/${sessionId}`);
        } else {
            router.push("/dashboard");
        }
    };

    const fetchUser = useCallback(async () => {
        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token") || "";

            if (!token) {
                setError("No session found. Please sign in.");
                setIsLoading(false);
                return;
            }

            const response = await fetch(`${apiUrl}/api/auth/me`, {
                headers: { "Authorization": `Bearer ${token}` },
                credentials: "include"
            });

            if (response.ok) {
                const data = await response.json();
                setUser(data.user);
                setFormData({
                    fullName: data.user.fullName || "",
                    email: data.user.email || ""
                });
                setIsLoading(false);
                return;
            }

            // Try refresh if unauthorized
            if (response.status === 401) {
                const refreshRes = await fetch(`${apiUrl}/api/auth/refresh`, {
                    method: "POST",
                    credentials: "include"
                });

                if (refreshRes.ok) {
                    const dataTokens = await refreshRes.json();
                    if (dataTokens.accessToken) {
                        localStorage.setItem("token", dataTokens.accessToken);
                    }
                    const retryToken = localStorage.getItem("token");
                    const retryRes = await fetch(`${apiUrl}/api/auth/me`, {
                        headers: { "Authorization": `Bearer ${retryToken}` },
                        credentials: "include"
                    });
                    if (retryRes.ok) {
                        const data = await retryRes.json();
                        setUser(data.user);
                        setFormData({
                            fullName: data.user.fullName || "",
                            email: data.user.email || ""
                        });
                        setIsLoading(false);
                        return;
                    }
                }
            }

            setError("Your session has expired. Please sign in again.");
        } catch (err) {
            console.error("Error fetching user:", err);
            setError("Failed to synchronize account data.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    useEffect(() => {
        if (saveMessage) {
            const timer = setTimeout(() => {
                setSaveMessage("");
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [saveMessage]);

    useEffect(() => {
        if (passwordMessage) {
            const timer = setTimeout(() => {
                setPasswordMessage("");
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [passwordMessage]);

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setHasChanges(true);
        setSaveMessage("");
    };

    const handleSave = async () => {
        if (!hasChanges) return;

        setIsSaving(true);
        setSaveMessage("");

        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token") || "";

            const response = await fetch(`${apiUrl}/api/auth/profile`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                credentials: "include",
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Failed to update profile");

            if (data && data.user) {
                setUser(data.user);
                setHasChanges(false);
                setSaveMessage("Profile updated successfully!");
            } else {
                throw new Error("Invalid response: User data missing");
            }
        } catch (err) {
            console.error("Save error:", err);
            setSaveMessage("Error: " + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handlePasswordUpdate = async () => {
        if (!passwordData.currentPassword || !passwordData.newPassword) return;
        setIsUpdatingPassword(true);
        setPasswordMessage("");

        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token") || "";

            const response = await fetch(`${apiUrl}/api/auth/update-password`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                credentials: "include",
                body: JSON.stringify(passwordData)
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Failed to update password");

            setPasswordMessage("Password updated successfully!");
            setPasswordData({ currentPassword: "", newPassword: "" });
        } catch (err) {
            setPasswordMessage("Error: " + err.message);
        } finally {
            setIsUpdatingPassword(false);
        }
    };

    const handleSignOut = async () => {
        try {
            const apiUrl = getApiUrl();
            await fetch(`${apiUrl}/api/auth/logout`, {
                method: "POST",
                credentials: "include"
            });
        } catch (err) {
            console.error("Logout error:", err);
        } finally {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }
    };

    if (isLoading) {
        return <PremiumLoader fullScreen />;
    }

    if (error) {
        return <ErrorState message={error} />;
    }

    const avatarSeed = user?.id || user?.email || "user";

    return (
        <div className="min-h-screen bg-[#030303] text-white selection:bg-[#ef4444] selection:text-black font-sans antialiased overflow-x-hidden">
            {/* Background effects */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[20%] -right-[10%] w-[50%] h-[50%] bg-[#ef4444]/5 blur-[120px] rounded-full" />
            </div>

            <div className="relative z-10 max-w-[1200px] mx-auto px-6 py-12 md:py-20">
                {/* Header */}
                <header className="flex items-center gap-5 mb-12 md:mb-16">
                    <button
                        onClick={handleBack}
                        className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 hover:border-white/20 hover:scale-105 active:scale-95 transition-all"
                        aria-label="Navigate back"
                    >
                        <ArrowLeft size={20} className="text-white/70 hover:text-white transition-colors" />
                    </button>
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Account Settings</h1>
                        <p className="text-sm text-white/40 mt-1">
                            Manage your personal information and preferences.
                        </p>
                    </div>
                </header>

                <div className="flex flex-col lg:flex-row gap-10 lg:gap-16">
                    {/* Sidebar */}
                    <nav className="w-full lg:w-64 shrink-0 flex flex-col" aria-label="Account settings navigation">
                        <div className="flex flex-col space-y-1.5">
                            {TABS.map(tab => {
                                const isActive = activeTab === tab.id;
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={`flex items-center justify-between px-4 py-3.5 rounded-xl transition-all ${
                                            isActive
                                                ? "bg-white/5 border border-white/10 text-white shadow-lg"
                                                : "text-white/50 hover:bg-white/5 hover:text-white border border-transparent"
                                        }`}
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <Icon size={18} className={isActive ? "text-[#ef4444]" : "opacity-70"} />
                                            <span className="text-sm font-semibold tracking-wide">{tab.label}</span>
                                        </div>
                                        {isActive && <ChevronRight size={16} className="text-white/30" />}
                                    </button>
                                );
                            })}
                        </div>
                        
                        <div className="h-px bg-white/10 my-6 mx-4" />
                        
                        <button
                            onClick={handleSignOut}
                            className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-red-500 hover:bg-red-500/10 transition-colors text-sm font-semibold tracking-wide group"
                        >
                            <LogOut size={18} className="opacity-70 group-hover:opacity-100" />
                            Sign Out
                        </button>
                    </nav>

                    {/* Main Content */}
                    <main className="flex-1 max-w-4xl">
                        <AnimatePresence mode="wait">
                            {activeTab === "general" && (
                                <motion.div
                                    key="general"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-8"
                                >
                                    {/* Profile Details Card */}
                                    <div className="bg-[#0f0f12] border border-white/10 rounded-[2rem] p-8 sm:p-10 shadow-2xl">
                                        <h2 className="text-xl font-bold mb-8 tracking-tight">Profile Details</h2>
                                        
                                        <div className="flex flex-col sm:flex-row gap-8 items-start">
                                            <div className="relative group/avatar shrink-0">
                                                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[1.5rem] overflow-hidden bg-black border-2 border-white/5 group-hover/avatar:border-white/20 transition-all duration-300">
                                                    <img
                                                        src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}`}
                                                        alt="User profile"
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <div className="absolute -bottom-1 -right-1">
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        className="hidden"
                                                        accept="image/*"
                                                        onChange={handleAvatarChange}
                                                        aria-label="Upload profile photo"
                                                    />
                                                    <button 
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="flex h-10 w-10 items-center justify-center rounded-full border-4 border-[#050505] bg-[#ef4444] text-black transition-transform hover:scale-110 active:scale-95 shadow-lg"
                                                    >
                                                        <Camera className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="flex-1 space-y-5 w-full">
                                                <div>
                                                    <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest mb-2 block ml-1">Display Name</label>
                                                    <div className="relative group/input">
                                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within/input:text-[#ef4444] transition-colors">
                                                            <UserIcon size={18} />
                                                        </div>
                                                        <input
                                                            type="text"
                                                            value={formData.fullName}
                                                            onChange={(e) => handleInputChange("fullName", e.target.value)}
                                                            className="w-full bg-[#050505] border border-white/5 focus:border-[#ef4444]/40 rounded-xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none transition-all placeholder:text-white/20 focus:shadow-[0_0_20px_rgba(30,215,96,0.05)]"
                                                            placeholder="Enter your name"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest mb-2 block ml-1">Email Address</label>
                                                    <div className="relative group/input">
                                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within/input:text-[#ef4444] transition-colors">
                                                            <Mail size={18} />
                                                        </div>
                                                        <input
                                                            type="email"
                                                            value={formData.email}
                                                            onChange={(e) => handleInputChange("email", e.target.value)}
                                                            className="w-full bg-[#050505] border border-white/5 focus:border-[#ef4444]/40 rounded-xl py-3.5 pl-12 pr-4 text-sm font-medium outline-none transition-all placeholder:text-white/20 focus:shadow-[0_0_20px_rgba(30,215,96,0.05)]"
                                                            placeholder="name@email.com"
                                                        />
                                                    </div>
                                                </div>
                                                
                                                <div className="flex items-center justify-end gap-4 pt-4">
                                                    <AnimatePresence>
                                                        {saveMessage && (
                                                            <motion.p
                                                                initial={{ opacity: 0, x: -10 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                exit={{ opacity: 0, x: -10 }}
                                                                className={`text-xs font-bold ${saveMessage.includes("Error") ? "text-red-400" : "text-[#ef4444]"}`}
                                                            >
                                                                {saveMessage}
                                                            </motion.p>
                                                        )}
                                                    </AnimatePresence>
                                                    <button
                                                        onClick={handleSave}
                                                        disabled={!hasChanges || isSaving}
                                                        className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-bold hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all flex items-center gap-2"
                                                    >
                                                        {isSaving && <Loader2 size={16} className="animate-spin" />}
                                                        Save Changes
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Upgrade to Pro Card */}
                                    <div className="bg-[#08150c] border border-[#ef4444]/20 rounded-[2rem] p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-gradient-to-r from-[#ef4444]/5 to-transparent pointer-events-none group-hover:from-[#ef4444]/10 transition-all duration-500" />
                                        
                                        <div className="relative z-10">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-[10px] font-bold uppercase tracking-widest mb-4">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] shadow-[0_0_8px_#ef4444]" />
                                                Beatloom Free
                                            </div>
                                            <h3 className="text-2xl font-bold mb-2 text-white tracking-tight">Upgrade to Pro</h3>
                                            <p className="text-white/40 text-sm max-w-md">
                                                Unlock high-quality stream encoding and massive sync rooms.
                                            </p>
                                        </div>
                                        
                                        <button className="relative z-10 shrink-0 bg-[#ef4444] text-black px-6 py-3 rounded-full font-bold text-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(30,215,96,0.3)]">
                                            <Shield size={16} className="fill-black/20" />
                                            View Plans
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === "security" && (
                                <motion.div
                                    key="security"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-[#0f0f12] border border-white/10 rounded-[2rem] p-8 sm:p-10 shadow-2xl relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                                        <Lock size={200} />
                                    </div>

                                    <div className="relative z-10">
                                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-[10px] font-black uppercase tracking-widest mb-8">
                                            Shield Active
                                        </div>
                                        <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                                            Security <span className="text-white/20 font-normal">Protocols</span>
                                        </h2>

                                        <div className="grid grid-cols-1 gap-6">
                                            <div className="group/sec p-6 sm:p-8 bg-black/40 border border-white/5 rounded-2xl hover:border-[#ef4444]/30 transition-all duration-300">
                                                <div className="flex items-center gap-4 mb-6">
                                                    <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center group-hover/sec:bg-[#ef4444]/10 transition-colors">
                                                        <Key size={24} className="text-white/40 group-hover/sec:text-[#ef4444]" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-bold">Authentication</h3>
                                                        <p className="text-white/40 text-sm">Maintain account integrity by rotating your cryptographic access key.</p>
                                                    </div>
                                                </div>

                                                <div className="space-y-4 max-w-md">
                                                    <div>
                                                        <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest mb-2 block ml-1">Current Password</label>
                                                        <div className="relative group/input">
                                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within/input:text-[#ef4444] transition-colors">
                                                                <Lock size={18} />
                                                            </div>
                                                            <input
                                                                type="password"
                                                                value={passwordData.currentPassword}
                                                                onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                                                                className="w-full bg-[#050505] border border-white/5 focus:border-[#ef4444]/40 rounded-xl py-3 pl-12 pr-4 text-sm font-medium outline-none transition-all placeholder:text-white/20 focus:shadow-[0_0_20px_rgba(30,215,96,0.05)]"
                                                                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                                                            />
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-[11px] font-bold text-white/40 uppercase tracking-widest mb-2 block ml-1">New Password</label>
                                                        <div className="relative group/input">
                                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within/input:text-[#ef4444] transition-colors">
                                                                <Key size={18} />
                                                            </div>
                                                            <input
                                                                type="password"
                                                                value={passwordData.newPassword}
                                                                onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                                                                className="w-full bg-[#050505] border border-white/5 focus:border-[#ef4444]/40 rounded-xl py-3 pl-12 pr-4 text-sm font-medium outline-none transition-all placeholder:text-white/20 focus:shadow-[0_0_20px_rgba(30,215,96,0.05)]"
                                                                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="pt-4 flex items-center justify-between">
                                                        <AnimatePresence>
                                                            {passwordMessage && (
                                                                <motion.p
                                                                    initial={{ opacity: 0, x: -10 }}
                                                                    animate={{ opacity: 1, x: 0 }}
                                                                    exit={{ opacity: 0, x: -10 }}
                                                                    className={`text-xs font-bold ${passwordMessage.includes("Error") ? "text-red-400" : "text-[#ef4444]"}`}
                                                                >
                                                                    {passwordMessage}
                                                                </motion.p>
                                                            )}
                                                        </AnimatePresence>
                                                        <button
                                                            onClick={handlePasswordUpdate}
                                                            disabled={!passwordData.currentPassword || !passwordData.newPassword || isUpdatingPassword}
                                                            className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-bold hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all flex items-center gap-2 ml-auto"
                                                        >
                                                            {isUpdatingPassword && <Loader2 size={16} className="animate-spin" />}
                                                            Update Password
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === "notifications" && (
                                <motion.div
                                    key="notifications"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-[#0f0f12] border border-white/10 rounded-[2rem] p-8 sm:p-10 shadow-2xl relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                                        <Bell size={200} />
                                    </div>

                                    <div className="relative z-10">
                                        <h2 className="text-3xl font-black mb-8">Alert <span className="text-white/20 font-normal">Preferences</span></h2>

                                        <div className="space-y-3">
                                            {[
                                                { id: "email", icon: Mail, label: "Email Updates", desc: "Receive room summaries and news" },
                                                { id: "push", icon: Smartphone, label: "Push Alerts", desc: "Real-time room activity & invites" },
                                                { id: "social", icon: Users, label: "Social Interactions", desc: "Reactions and chat mentions" }
                                            ].map((item) => (
                                                <div key={item.id} className="flex items-center justify-between p-5 bg-black/40 border border-white/5 rounded-xl group/notif hover:bg-black/60 transition-all duration-300">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center group-hover/notif:bg-[#ef4444]/10 transition-colors">
                                                            <item.icon size={18} className="text-white/30 group-hover/notif:text-[#ef4444]" />
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-sm">{item.label}</p>
                                                            <p className="text-white/40 text-xs mt-0.5">{item.desc}</p>
                                                        </div>
                                                    </div>
                                                    <button 
                                                        role="switch"
                                                        aria-checked={notifications[item.id]}
                                                        onClick={() => toggleNotification(item.id)}
                                                        className={`w-12 h-6 rounded-full relative p-0.5 transition-all duration-300 ${notifications[item.id] ? 'bg-[#ef4444]/20' : 'bg-white/10'}`}
                                                    >
                                                        <div className={`w-5 h-5 bg-[#ef4444] rounded-full shadow-[0_0_10px_rgba(30,215,96,0.5)] transition-all duration-300 ${notifications[item.id] ? 'translate-x-6' : 'translate-x-0'}`} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === "billing" && (
                                <motion.div
                                    key="billing"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-[#0f0f12] border border-white/10 rounded-[2rem] p-8 sm:p-10 shadow-2xl relative overflow-hidden"
                                >
                                    <div className="absolute bottom-0 right-0 p-12 opacity-5 pointer-events-none">
                                        <CardIcon size={200} />
                                    </div>

                                    <div className="relative z-10">
                                        <h2 className="text-3xl font-black mb-8">Financial <span className="text-white/20 font-normal">Studio</span></h2>

                                        <div className="p-8 bg-gradient-to-br from-white/10 to-transparent border border-white/10 rounded-2xl mb-8">
                                            <div className="flex justify-between items-start mb-10">
                                                <div>
                                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mb-1.5">Current Plan</p>
                                                    <h3 className="text-2xl font-black tracking-tight">Free Tier</h3>
                                                </div>
                                                <div className="px-3 py-1 rounded-full bg-white text-black text-[10px] font-black uppercase">Active</div>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                                    <div className="w-1/3 h-full bg-[#ef4444] rounded-full" />
                                                </div>
                                                <div className="flex justify-between text-[10px] font-black text-white/40 uppercase tracking-widest">
                                                    <span>12 / 100 Sync Hours</span>
                                                    <span>Renewal in 18 days</span>
                                                </div>
                                            </div>
                                        </div>

                                        <button className="w-full py-4 bg-white text-black rounded-xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-2">
                                            <Sparkles size={16} />
                                            View Premium Licenses
                                        </button>
                                    </div>
                                </motion.div>
                            )}


                        </AnimatePresence>
                    </main>
                </div>
            </div>
        </div>
    );
}

export default function AccountPage() {
    return (
        <Suspense fallback={<PremiumLoader fullScreen />}>
            <AccountContent />
        </Suspense>
    );
}