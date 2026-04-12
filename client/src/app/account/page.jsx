"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft, Camera, User as UserIcon, Mail, Shield, Bell,
    CreditCard, Smartphone, LogOut, ChevronRight, Loader2, AlertCircle
} from "lucide-react";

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
            className={`flex items-center justify-between w-full p-3 rounded-xl text-sm font-semibold transition-all ${
                active 
                    ? "bg-white/10 text-white shadow-lg border border-white/5" 
                    : "text-white/50 hover:bg-white/5 hover:text-white"
            }`}
            aria-current={active ? "page" : undefined}
        >
            <div className="flex items-center gap-3">
                <Icon size={16} className={active ? "text-[#1ed760]" : ""} aria-hidden="true" />
                {label}
            </div>
            {active && <ChevronRight size={14} className="text-white/30" aria-hidden="true" />}
        </button>
    );
}

/** @param {{ message: string }} props */
function ErrorState({ message }) {
    return (
        <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6">
            <div className="text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
                <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
                <p className="text-white/60 mb-6">{message}</p>
                <Link 
                    href="/login" 
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 px-6 py-3 rounded-full transition-colors"
                >
                    <ArrowLeft size={16} /> Go to Login
                </Link>
            </div>
        </div>
    );
}

function AccountContent() {
    const searchParams = useSearchParams();
    const tabFromUrl = searchParams.get("tab");
    const [activeTab, setActiveTab] = useState(() => {
        // Check if tab from URL is valid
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
            const { getApiUrl } = await import("../../lib/config.js");
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token") || "";
            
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
                return;
            }
            
            // Try refreshing token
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
                    return;
                }
            }
            
            setError("Session expired. Please login again.");
        } catch (err) {
            console.error("Error fetching user:", err);
            setError("Failed to load account data.");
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
        
        // Simulate API call - replace with actual endpoint
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setIsSaving(false);
        setHasChanges(false);
        setSaveMessage("Profile updated successfully!");
        
        // Clear success message after 3 seconds
        setTimeout(() => setSaveMessage(""), 3000);
    };

    const handleSignOut = async () => {
        try {
            const { getApiUrl } = await import("../../lib/config.js");
            const apiUrl = getApiUrl();
            await fetch(`${apiUrl}/api/auth/logout`, {
                method: "POST",
                credentials: "include"
            });
        } catch (err) {
            console.error("Logout error:", err);
        } finally {
            window.location.href = "/login";
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-[#1ed760] animate-spin" aria-hidden="true" />
                <span className="sr-only">Loading account...</span>
            </div>
        );
    }

    if (error) {
        return <ErrorState message={error} />;
    }

    const avatarSeed = user?.fullName || user?.email || "user";

    return (
        <div className="min-h-screen bg-[#09090b] text-white selection:bg-[#1ed760] selection:text-black">
            {/* Background effects */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#1ed760]/10 blur-[120px] rounded-full mix-blend-screen opacity-50" />
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-black blur-[100px] rounded-full mix-blend-multiply opacity-80" />
            </div>

            <div className="relative z-10 max-w-4xl mx-auto px-6 py-12 lg:px-8">
                {/* Header */}
                <motion.header 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-6 mb-16"
                >
                    <Link 
                        href="/dashboard" 
                        className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-colors border border-white/10"
                        aria-label="Back to dashboard"
                    >
                        <ArrowLeft size={20} aria-hidden="true" />
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
                        <p className="text-white/50 text-sm mt-1 font-medium">
                            Manage your personal information and preferences.
                        </p>
                    </div>
                </motion.header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    {/* Sidebar */}
                    <motion.nav 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="lg:col-span-3 space-y-1"
                        aria-label="Account settings navigation"
                    >
                        {TABS.map(tab => (
                            <AccountTab 
                                key={tab.id}
                                icon={tab.icon} 
                                label={tab.label} 
                                active={activeTab === tab.id}
                                onClick={() => setActiveTab(tab.id)}
                            />
                        ))}
                        
                        <div className="h-px bg-white/10 my-4 mx-2" />
                        
                        <button 
                            onClick={handleSignOut}
                            className="flex items-center gap-3 w-full p-3 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-500/10 transition-colors"
                        >
                            <LogOut size={16} aria-hidden="true" />
                            Sign Out
                        </button>
                    </motion.nav>

                    {/* Main Content */}
                    <main className="lg:col-span-9 space-y-10">
                        <AnimatePresence mode="wait">
                            {activeTab === "general" && (
                                <motion.div
                                    key="general"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="space-y-10"
                                >
                                    {/* Profile Section */}
                                    <section className="bg-[#111114] border border-white/5 rounded-3xl p-8 shadow-xl">
                                        <h2 className="text-xl font-bold mb-6">Profile Details</h2>
                                        
                                        <div className="flex flex-col sm:flex-row gap-8 items-start">
                                            {/* Avatar */}
                                            <div className="relative group shrink-0">
                                                <div className="w-28 h-28 rounded-2xl overflow-hidden bg-white/5 border-2 border-white/10">
                                                    <img 
                                                        src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}`}
                                                        alt={`${formData.fullName || "User"}'s avatar`}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                    />
                                                </div>
                                                <button 
                                                    className="absolute -bottom-2 -right-2 bg-[#1ed760] text-black w-10 h-10 rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-transform opacity-0 group-hover:opacity-100 focus:opacity-100"
                                                    aria-label="Change profile picture"
                                                >
                                                    <Camera size={18} fill="currentColor" />
                                                </button>
                                            </div>
                                            
                                            {/* Form Fields */}
                                            <div className="flex-1 space-y-5 w-full">
                                                <div className="space-y-2">
                                                    <label 
                                                        htmlFor="fullName"
                                                        className="text-xs font-bold text-white/50 uppercase tracking-widest"
                                                    >
                                                        Display Name
                                                    </label>
                                                    <div className="flex bg-black/40 border border-white/10 rounded-xl overflow-hidden focus-within:border-[#1ed760] transition-colors">
                                                        <div className="pl-4 flex items-center text-white/30">
                                                            <UserIcon size={16} aria-hidden="true" />
                                                        </div>
                                                        <input 
                                                            id="fullName"
                                                            type="text" 
                                                            value={formData.fullName}
                                                            onChange={(e) => handleInputChange("fullName", e.target.value)}
                                                            placeholder="Your name"
                                                            className="w-full bg-transparent px-3 py-3 text-sm font-semibold outline-none text-white placeholder:text-white/30"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <label 
                                                        htmlFor="email"
                                                        className="text-xs font-bold text-white/50 uppercase tracking-widest"
                                                    >
                                                        Email Address
                                                    </label>
                                                    <div className="flex bg-black/40 border border-white/10 rounded-xl overflow-hidden focus-within:border-[#1ed760] transition-colors">
                                                        <div className="pl-4 flex items-center text-white/30">
                                                            <Mail size={16} aria-hidden="true" />
                                                        </div>
                                                        <input 
                                                            id="email"
                                                            type="email" 
                                                            value={formData.email}
                                                            onChange={(e) => handleInputChange("email", e.target.value)}
                                                            placeholder="your@email.com"
                                                            className="w-full bg-transparent px-3 py-3 text-sm font-semibold outline-none text-white placeholder:text-white/30"
                                                        />
                                                    </div>
                                                </div>
                                                
                                                {/* Save Button */}
                                                <div className="flex items-center justify-end gap-4 pt-2">
                                                    {saveMessage && (
                                                        <span className="text-sm text-[#1ed760]">{saveMessage}</span>
                                                    )}
                                                    <button 
                                                        onClick={handleSave}
                                                        disabled={!hasChanges || isSaving}
                                                        className="bg-[#1ed760] text-black px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#1db954] disabled:bg-white/10 disabled:text-white/30 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                                                    >
                                                        {isSaving ? (
                                                            <>
                                                                <Loader2 size={16} className="animate-spin" />
                                                                Saving...
                                                            </>
                                                        ) : (
                                                            "Save Changes"
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Subscription Section */}
                                    <section className="bg-gradient-to-br from-[#1ed760]/10 to-transparent border border-[#1ed760]/20 rounded-3xl p-8 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-64 h-64 bg-[#1ed760]/10 blur-[60px] rounded-full pointer-events-none" />
                                        
                                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 relative z-10">
                                            <div>
                                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1ed760]/20 border border-[#1ed760]/30 text-[#1ed760] text-xs font-black uppercase tracking-widest mb-3">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#1ed760] animate-pulse" />
                                                    BeatLoom Free
                                                </div>
                                                <h2 className="text-xl font-bold mb-1">Upgrade to Pro</h2>
                                                <p className="text-sm text-white/60 font-medium">
                                                    Unlock high-quality stream encoding and massive sync rooms.
                                                </p>
                                            </div>
                                            <button className="bg-[#1ed760] text-black px-7 py-3 rounded-full text-sm font-black hover:bg-[#1db954] hover:shadow-[0_0_30px_rgba(30,215,96,0.4)] transition-all flex items-center gap-2 whitespace-nowrap">
                                                <Shield size={16} fill="currentColor" /> View Plans
                                            </button>
                                        </div>
                                    </section>
                                </motion.div>
                            )}

                            {activeTab === "security" && (
                                <motion.div
                                    key="security"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="bg-[#111114] border border-white/5 rounded-3xl p-8 shadow-xl"
                                >
                                    <h2 className="text-xl font-bold mb-6">Security Settings</h2>
                                    <p className="text-white/50">Password change and two-factor authentication coming soon.</p>
                                </motion.div>
                            )}

                            {activeTab === "notifications" && (
                                <motion.div
                                    key="notifications"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="bg-[#111114] border border-white/5 rounded-3xl p-8 shadow-xl"
                                >
                                    <h2 className="text-xl font-bold mb-6">Notification Preferences</h2>
                                    <p className="text-white/50">Manage your email and push notification settings.</p>
                                </motion.div>
                            )}

                            {activeTab === "billing" && (
                                <motion.div
                                    key="billing"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="bg-[#111114] border border-white/5 rounded-3xl p-8 shadow-xl"
                                >
                                    <h2 className="text-xl font-bold mb-6">Billing Information</h2>
                                    <p className="text-white/50">View and manage your subscription and payment methods.</p>
                                </motion.div>
                            )}

                            {activeTab === "devices" && (
                                <motion.div
                                    key="devices"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className="bg-[#111114] border border-white/5 rounded-3xl p-8 shadow-xl"
                                >
                                    <h2 className="text-xl font-bold mb-6">Connected Devices</h2>
                                    <p className="text-white/50">Manage devices that are currently logged into your account.</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </main>
                </div>
            </div>
        </div>
    );
}

import { Suspense } from 'react';

export default function AccountPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6">
                <Loader2 className="w-8 h-8 text-[#1ed760] animate-spin" aria-hidden="true" />
            </div>
        }>
            <AccountContent />
        </Suspense>
    );
}