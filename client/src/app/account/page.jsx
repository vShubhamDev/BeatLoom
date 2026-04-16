"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
    { id: "devices", icon: Smartphone, label: "Devices" },
];

/** @param {{ icon: React.ComponentType, label: string, active: boolean, onClick: () => void }} props */
function AccountTab({ icon: Icon, label, active, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center justify-between w-full p-4 rounded-2xl text-sm font-bold transition-all duration-300 ${
                active 
                    ? "bg-white text-black shadow-[0_10px_25px_rgba(255,255,255,0.1)] scale-[1.02]" 
                    : "text-white/40 hover:bg-white/5 hover:text-white"
            }`}
            aria-current={active ? "page" : undefined}
        >
            <div className="flex items-center gap-3">
                <Icon size={18} className={active ? "text-black" : "text-white/20"} aria-hidden="true" />
                {label}
            </div>
            {active && <ChevronRight size={14} className="text-black/30" aria-hidden="true" />}
        </button>
    );
}

/** @param {{ message: string }} props */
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
    const tabFromUrl = searchParams.get("tab");
    const [activeTab, setActiveTab] = useState(() => {
        const validTabs = ["general", "security", "notifications", "billing", "devices"];
        return validTabs.includes(tabFromUrl) ? tabFromUrl : "general";
    });
    const [user, setUser] = useState(null);
    const [formData, setFormData] = useState({ fullName: "", email: "" });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [hasChanges, setHasChanges] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");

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
            
            setUser(data.user);
            setHasChanges(false);
            setSaveMessage("Profile updated successfully!");
        } catch (err) {
            console.error("Save error:", err);
            setSaveMessage("Error: " + err.message);
        } finally {
            setIsSaving(false);
            setTimeout(() => setSaveMessage(""), 4000);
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
        <div className="min-h-screen bg-[#030303] text-white selection:bg-[#1ed760] selection:text-black font-sans antialiased overflow-x-hidden">
            {/* Background effects - Dynamic Mesh Gradient */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute -top-[10%] -right-[10%] w-[70%] h-[70%] bg-[#1ed760]/5 blur-[120px] rounded-full animate-pulse duration-[10s]" />
                <div className="absolute top-[20%] -left-[10%] w-[50%] h-[50%] bg-purple-600/5 blur-[100px] rounded-full animate-pulse duration-[15s] delay-700" />
                <div className="absolute -bottom-[10%] left-[20%] w-[60%] h-[60%] bg-blue-600/5 blur-[120px] rounded-full animate-pulse duration-[12s] delay-1000" />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 lg:px-8">
                {/* Header */}
                <motion.header 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-20"
                >
                    <div className="flex items-center gap-8">
                        <Link 
                            href="/dashboard" 
                            className="group p-4 bg-white/5 hover:bg-[#1ed760] rounded-3xl transition-all duration-500 border border-white/10 hover:border-transparent hover:shadow-[0_20px_40px_rgba(30,215,96,0.2)]"
                            aria-label="Back to dashboard"
                        >
                            <ArrowLeft size={24} className="group-hover:text-black transition-colors" aria-hidden="true" />
                        </Link>
                        <div>
                            <h1 className="text-5xl font-black tracking-tight bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-transparent">Settings</h1>
                            <p className="text-white/30 text-xs mt-2 font-black tracking-[0.3em] uppercase">
                                Personal Identity Hub
                            </p>
                        </div>
                    </div>
                </motion.header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
                    {/* Sidebar */}
                    <motion.nav 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="lg:col-span-3"
                        aria-label="Account settings navigation"
                    >
                        <div className="sticky top-12 space-y-4">
                            <div className="bg-white/[0.02] border border-white/10 rounded-[2.5rem] p-3 backdrop-blur-3xl shadow-2xl">
                                {TABS.map(tab => (
                                    <AccountTab 
                                        key={tab.id}
                                        icon={tab.icon} 
                                        label={tab.label} 
                                        active={activeTab === tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                    />
                                ))}
                                
                                <div className="h-px bg-white/5 my-4 mx-6" />
                                
                                <button 
                                    onClick={handleSignOut}
                                    className="flex items-center gap-3 w-full p-4 rounded-2xl text-sm font-black text-red-500/60 hover:text-red-400 hover:bg-red-500/10 transition-all group"
                                >
                                    <LogOut size={18} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </motion.nav>

                    {/* Main Content */}
                    <main className="lg:col-span-9">
                        <AnimatePresence mode="wait">
                            {activeTab === "general" ? (
                                <motion.div
                                    key="general"
                                    initial={{ opacity: 0, scale: 0.98, y: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 1.02, y: -10 }}
                                    transition={{ type: "spring", damping: 20, stiffness: 100 }}
                                    className="space-y-12"
                                >
                                    {/* Profile Section */}
                                    <section className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-2xl relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 w-80 h-80 bg-[#1ed760]/5 blur-[80px] rounded-full -mr-32 -mt-32 transition-colors duration-1000 group-hover:bg-[#1ed760]/10" />
                                        
                                        <h2 className="text-3xl font-black mb-10 flex items-center gap-4 relative z-10">
                                            <div className="w-2 h-10 bg-[#1ed760] rounded-full shadow-[0_0_20px_rgba(30,215,96,0.5)]" />
                                            Identity
                                        </h2>
                                        
                                        <div className="flex flex-col md:flex-row gap-12 items-start relative z-10">
                                            <div className="relative group/avatar shrink-0 mx-auto md:mx-0">
                                                <div className="w-40 h-40 rounded-[2.5rem] overflow-hidden bg-black/40 border border-white/10 p-1.5 group-hover/avatar:border-[#1ed760]/50 transition-all duration-700 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
                                                    <img 
                                                        src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}`}
                                                        alt={`${formData.fullName || "User"}'s avatar`}
                                                        className="w-full h-full object-cover rounded-[2rem] bg-[#111]"
                                                        loading="lazy"
                                                    />
                                                </div>
                                                <div className="mt-4 text-center">
                                                    <p className="text-sm font-bold text-[#1ed760]">@{user?.username || "username"}</p>
                                                </div>
                                                <button 
                                                    className="absolute -bottom-4 -right-4 bg-white text-black w-14 h-14 rounded-3xl flex items-center justify-center shadow-[0_15px_30px_rgba(0,0,0,0.4)] hover:scale-110 active:scale-90 transition-all duration-500 opacity-0 group-hover/avatar:opacity-100 focus:opacity-100 border border-black/5"
                                                    aria-label="Change profile picture"
                                                >
                                                    <Camera size={24} />
                                                </button>
                                            </div>
                                            
                                            <div className="flex-1 space-y-8 w-full">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div className="space-y-3">
                                                        <label 
                                                            htmlFor="fullName"
                                                            className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] pl-1"
                                                        >
                                                            Full Name
                                                        </label>
                                                        <div className="relative group/input">
                                                            <div className="absolute inset-0 bg-[#1ed760]/10 rounded-2xl blur-xl opacity-0 group-focus-within/input:opacity-100 transition-opacity duration-700" />
                                                            <div className="relative flex bg-black/40 border border-white/5 rounded-2xl overflow-hidden focus-within:border-white/20 focus-within:bg-black/80 transition-all duration-500">
                                                                <div className="pl-6 flex items-center text-white/10">
                                                                    <UserIcon size={20} aria-hidden="true" />
                                                                </div>
                                                                <input 
                                                                    id="fullName"
                                                                    type="text" 
                                                                    value={formData.fullName}
                                                                    onChange={(e) => handleInputChange("fullName", e.target.value)}
                                                                    placeholder="Enter your name"
                                                                    className="w-full bg-transparent px-5 py-5 text-lg font-bold outline-none text-white placeholder:text-white/10"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-3">
                                                        <label 
                                                            htmlFor="email"
                                                            className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] pl-1"
                                                        >
                                                            Email Address
                                                        </label>
                                                        <div className="relative group/input">
                                                            <div className="absolute inset-0 bg-blue-500/10 rounded-2xl blur-xl opacity-0 group-focus-within/input:opacity-100 transition-opacity duration-700" />
                                                            <div className="relative flex bg-black/40 border border-white/5 rounded-2xl overflow-hidden focus-within:border-white/20 focus-within:bg-black/80 transition-all duration-500">
                                                                <div className="pl-6 flex items-center text-white/10">
                                                                    <Mail size={20} aria-hidden="true" />
                                                                </div>
                                                                <input 
                                                                    id="email"
                                                                    type="email" 
                                                                    value={formData.email}
                                                                    onChange={(e) => handleInputChange("email", e.target.value)}
                                                                    placeholder="you@example.com"
                                                                    className="w-full bg-transparent px-5 py-5 text-lg font-bold outline-none text-white placeholder:text-white/10"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex flex-col sm:flex-row items-center justify-end gap-8 pt-6">
                                                    <AnimatePresence>
                                                        {saveMessage && (
                                                            <motion.div 
                                                                initial={{ opacity: 0, x: 20 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                exit={{ opacity: 0, scale: 0.9 }}
                                                                className={`flex items-center gap-2 text-sm font-black tracking-wide ${saveMessage.includes("Error") ? "text-red-400" : "text-[#1ed760]"}`}
                                                            >
                                                                {!saveMessage.includes("Error") && <div className="w-1.5 h-1.5 rounded-full bg-[#1ed760] animate-ping" />}
                                                                {saveMessage}
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                    <button 
                                                        onClick={handleSave}
                                                        disabled={!hasChanges || isSaving}
                                                        className="relative group/btn w-full sm:w-auto overflow-hidden bg-white text-black px-12 py-5 rounded-2xl text-base font-black hover:scale-[1.05] active:scale-[0.95] disabled:bg-white/5 disabled:text-white/10 disabled:scale-100 disabled:cursor-not-allowed transition-all duration-500 shadow-2xl shadow-white/5"
                                                    >
                                                        <div className="absolute inset-0 bg-gradient-to-r from-[#1ed760] to-emerald-400 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500" />
                                                        <span className="relative z-10 flex items-center justify-center gap-3">
                                                            {isSaving ? (
                                                                <>
                                                                    <Loader2 size={20} className="animate-spin" />
                                                                    Synchronizing...
                                                                </>
                                                            ) : (
                                                                <>
                                                                    Save Changes
                                                                    <ChevronRight size={20} />
                                                                </>
                                                            )}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Subscription Section - Ultra Premium */}
                                    <section className="group relative bg-[#0a0a0c] border border-white/5 rounded-[3.5rem] p-1 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-br from-[#1ed760]/30 via-transparent to-blue-600/20 opacity-40 blur-3xl animate-pulse" />
                                        <div className="relative bg-[#0d0d10]/90 backdrop-blur-3xl rounded-[3.4rem] p-10 md:p-14 flex flex-col md:flex-row justify-between items-center gap-10 overflow-hidden">
                                            <div className="absolute -bottom-32 -right-32 w-[30rem] h-[30rem] bg-[#1ed760]/10 blur-[120px] rounded-full group-hover:bg-[#1ed760]/20 transition-all duration-1000" />
                                            
                                            <div className="text-center md:text-left relative z-10 space-y-4">
                                                <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-white/40 text-[10px] font-black uppercase tracking-[0.3em]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-white/20 animate-pulse" />
                                                    Base Membership
                                                </div>
                                                <h2 className="text-4xl md:text-5xl font-black mb-2 leading-tight">
                                                    Upgrade to <span className="bg-gradient-to-r from-[#1ed760] to-emerald-400 bg-clip-text text-transparent">Loom Pro</span>
                                                </h2>
                                                <p className="text-lg text-white/40 font-medium max-w-md leading-relaxed">
                                                    Unlock studio-grade spatial audio, private lounge access, and unlimited synchronization.
                                                </p>
                                            </div>
                                            
                                            <button className="relative group/pro bg-white text-black px-12 py-6 rounded-3xl text-lg font-black hover:shadow-[0_20px_60px_rgba(255,255,255,0.1)] hover:scale-[1.08] active:scale-[0.95] transition-all duration-500 flex items-center gap-4 whitespace-nowrap overflow-hidden">
                                                <span className="relative z-10 flex items-center gap-3">
                                                    Explore Plans <Shield size={22} className="fill-black/10" />
                                                </span>
                                            </button>
                                        </div>
                                    </section>
                                </motion.div>
                            ) : (
                                <>
                                    {activeTab === "security" && (
                                        <motion.div
                                            key="security"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-14 shadow-2xl relative overflow-hidden"
                                        >
                                            <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                                                <Lock size={200} />
                                            </div>
                                            
                                            <div className="relative z-10">
                                                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1ed760]/10 border border-[#1ed760]/20 text-[#1ed760] text-[10px] font-black uppercase tracking-widest mb-8">
                                                    Shield Active
                                                </div>
                                                <h2 className="text-4xl font-black mb-10 flex items-center gap-4">
                                                    Security <span className="text-white/20">Protocols</span>
                                                </h2>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div className="group/sec p-8 bg-black/40 border border-white/5 rounded-3xl hover:border-[#1ed760]/30 transition-all duration-500">
                                                        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-6 group-hover/sec:bg-[#1ed760]/10 transition-colors">
                                                            <Key size={24} className="text-white/40 group-hover/sec:text-[#1ed760]" />
                                                        </div>
                                                        <h3 className="text-xl font-bold mb-3">Authentication</h3>
                                                        <p className="text-white/40 text-sm leading-relaxed mb-8">Maintain account integrity by rotating your cryptographic access key.</p>
                                                        <button className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-sm font-black hover:bg-white hover:text-black transition-all">Update Password</button>
                                                    </div>
                                                    
                                                    <div className="group/sec p-8 bg-black/40 border border-white/5 rounded-3xl hover:border-blue-500/30 transition-all duration-500">
                                                        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-6 group-hover/sec:bg-blue-500/10 transition-colors">
                                                            <Fingerprint size={24} className="text-white/40 group-hover/sec:text-blue-400" />
                                                        </div>
                                                        <h3 className="text-xl font-bold mb-3">Multi-Factor Auth</h3>
                                                        <p className="text-white/40 text-sm leading-relaxed mb-8">Dual-layer biometric or device-based validation for your session.</p>
                                                        <button className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-sm font-black hover:bg-white hover:text-black transition-all">Configure 2FA</button>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {activeTab === "notifications" && (
                                        <motion.div
                                            key="notifications"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-14 shadow-2xl relative overflow-hidden"
                                        >
                                            <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                                                <Bell size={200} />
                                            </div>
                                            
                                            <div className="relative z-10">
                                                <h2 className="text-4xl font-black mb-10">Alert <span className="text-white/20">Preferences</span></h2>
                                                
                                                <div className="space-y-4">
                                                    {[
                                                        { id: "email", icon: Mail, label: "Email Updates", desc: "Receive room summaries and news" },
                                                        { id: "push", icon: Smartphone, label: "Push Alerts", desc: "Real-time room activity & invites" },
                                                        { id: "social", icon: Users, label: "Social Interactions", desc: "Reactions and chat mentions" }
                                                    ].map((item) => (
                                                        <div key={item.id} className="flex items-center justify-between p-6 bg-black/40 border border-white/5 rounded-2xl group/notif hover:bg-black/60 transition-all duration-500">
                                                            <div className="flex items-center gap-5">
                                                                <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center group-hover/notif:bg-[#1ed760]/10 transition-colors">
                                                                    <item.icon size={20} className="text-white/30 group-hover/notif:text-[#1ed760]" />
                                                                </div>
                                                                <div>
                                                                    <p className="font-bold">{item.label}</p>
                                                                    <p className="text-white/20 text-xs">{item.desc}</p>
                                                                </div>
                                                            </div>
                                                            <div className="w-14 h-8 bg-white/10 rounded-full relative p-1 cursor-pointer">
                                                                <div className="w-6 h-6 bg-[#1ed760] rounded-full shadow-[0_0_15px_rgba(30,215,96,0.5)] float-right" />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {activeTab === "billing" && (
                                        <motion.div
                                            key="billing"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 md:p-14 shadow-2xl relative overflow-hidden"
                                        >
                                            <div className="absolute bottom-0 right-0 p-12 opacity-5 pointer-events-none">
                                                <CardIcon size={200} />
                                            </div>
                                            
                                            <div className="relative z-10">
                                                <h2 className="text-4xl font-black mb-10">Financial <span className="text-white/20">Studio</span></h2>
                                                
                                                <div className="p-10 bg-gradient-to-br from-white/10 to-transparent border border-white/10 rounded-[2.5rem] mb-10">
                                                    <div className="flex justify-between items-start mb-12">
                                                        <div>
                                                            <p className="text-white/30 text-[10px] font-black uppercase tracking-[0.3em] mb-2">Current Plan</p>
                                                            <h3 className="text-2xl font-black tracking-tight">Free Tier</h3>
                                                        </div>
                                                        <div className="px-4 py-1.5 rounded-full bg-white text-black text-[10px] font-black uppercase">Active</div>
                                                    </div>
                                                    
                                                    <div className="space-y-2">
                                                        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                                            <div className="w-1/3 h-full bg-[#1ed760] rounded-full" />
                                                        </div>
                                                        <div className="flex justify-between text-[10px] font-black text-white/20 uppercase tracking-widest">
                                                            <span>12 / 100 Sync Hours</span>
                                                            <span>Renewal in 18 days</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <button className="w-full py-5 bg-white text-black rounded-3xl font-black text-base hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-3">
                                                    <Sparkles size={18} />
                                                    View Premium Licenses
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}

                                    {activeTab === "devices" && (
                                        <motion.div
                                            key="devices"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            className="bg-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-12 shadow-2xl"
                                        >
                                            <h2 className="text-3xl font-black mb-6">Connected Devices</h2>
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/10">
                                                    <div className="w-12 h-12 bg-[#1ed760]/20 rounded-xl flex items-center justify-center">
                                                        <Smartphone className="text-[#1ed760]" size={24} />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h4 className="font-bold">Current Browser</h4>
                                                        <p className="text-xs text-white/30">Last active: Just now</p>
                                                    </div>
                                                    <span className="text-[10px] font-black uppercase bg-[#1ed760]/20 text-[#1ed760] px-3 py-1 rounded-full">Active</span>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </>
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