"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, X, BookOpen, RotateCcw } from "lucide-react";

export default function TutorialHelpButton({ onStartTutorial }) {
    const [isOpen, setIsOpen] = useState(false);

    const handleStartTutorial = () => {
        setIsOpen(false);
        // Remove tutorial completion flag to allow re-run
        localStorage.removeItem("hasSeenTutorial");
        if (onStartTutorial) {
            onStartTutorial();
        }
    };

    const handleResetOnboarding = () => {
        setIsOpen(false);
        // Remove both flags
        localStorage.removeItem("hasSeenTutorial");
        localStorage.removeItem("hasCompletedRoomSetup");
        // Reload to show onboarding
        window.location.reload();
    };

    return (
        <div className="fixed bottom-24 right-6 z-50">
            {/* Floating Help Button */}
            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(!isOpen)}
                className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${
                    isOpen 
                        ? "bg-white/10 border border-white/20" 
                        : "bg-[#1ed760] hover:bg-[#1ed760]/90"
                }`}
            >
                <AnimatePresence mode="wait">
                    {isOpen ? (
                        <motion.div
                            key="close"
                            initial={{ rotate: -90, opacity: 0 }}
                            animate={{ rotate: 0, opacity: 1 }}
                            exit={{ rotate: 90, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                        >
                            <X size={20} className="text-white" />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="help"
                            initial={{ rotate: 90, opacity: 0 }}
                            animate={{ rotate: 0, opacity: 1 }}
                            exit={{ rotate: -90, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                        >
                            <HelpCircle size={22} className="text-black" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.button>

            {/* Popup Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ type: "spring", duration: 0.3, bounce: 0.2 }}
                        className="absolute bottom-16 right-0 w-64 bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                    >
                        <div className="p-4 border-b border-white/5">
                            <h3 className="text-white font-bold text-sm">Need Help?</h3>
                            <p className="text-white/50 text-xs mt-1">
                                Learn how to use BeatLoom
                            </p>
                        </div>

                        <div className="p-2">
                            <button
                                onClick={handleStartTutorial}
                                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-colors text-left group"
                            >
                                <div className="w-9 h-9 rounded-lg bg-[#1ed760]/10 flex items-center justify-center group-hover:bg-[#1ed760]/20 transition-colors">
                                    <BookOpen size={18} className="text-[#1ed760]" />
                                </div>
                                <div>
                                    <p className="text-white text-sm font-medium">
                                        Start Tutorial
                                    </p>
                                    <p className="text-white/40 text-xs">
                                        Learn the basics in 30 seconds
                                    </p>
                                </div>
                            </button>

                            <button
                                onClick={handleResetOnboarding}
                                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-colors text-left group"
                            >
                                <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                                    <RotateCcw size={18} className="text-white/60" />
                                </div>
                                <div>
                                    <p className="text-white text-sm font-medium">
                                        Reset Onboarding
                                    </p>
                                    <p className="text-white/40 text-xs">
                                        See setup modal again
                                    </p>
                                </div>
                            </button>
                        </div>

                        <div className="p-4 pt-2 border-t border-white/5">
                            <p className="text-white/30 text-xs text-center">
                                Press <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-white/50">?</kbd> anytime for help
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
