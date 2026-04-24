"use client";

import React from "react";
import { motion } from "framer-motion";
import { Disc3, ArrowUp, Music, Sparkles } from "lucide-react";

export default function EmptyStateEnhanced() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center py-24 text-white/10"
        >
            {/* Animated Vinyl Disc */}
            <div className="relative">
                {/* Outer glow ring */}
                <motion.div
                    className="absolute inset-0 rounded-full"
                    animate={{
                        boxShadow: [
                            "0 0 30px rgba(30, 215, 96, 0.1)",
                            "0 0 60px rgba(30, 215, 96, 0.15)",
                            "0 0 30px rgba(30, 215, 96, 0.1)",
                        ],
                    }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                />

                {/* Vinyl disc */}
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ 
                        repeat: Infinity, 
                        duration: 8, 
                        ease: "linear" 
                    }}
                    className="relative"
                >
                    {/* Main disc */}
                    <div className="relative">
                        <Disc3 
                            size={140} 
                            className="text-white/10"
                            strokeWidth={1}
                        />
                        
                        {/* Center highlight */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-white/5 to-transparent" />
                        </div>
                    </div>
                    
                    {/* Grooves effect */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-24 h-24 rounded-full border border-white/5" />
                        <div className="absolute w-20 h-20 rounded-full border border-white/5" />
                        <div className="absolute w-16 h-16 rounded-full border border-white/5" />
                    </div>
                </motion.div>

                {/* Floating music notes */}
                <motion.div
                    className="absolute -top-4 -right-4"
                    animate={{
                        y: [-5, 5, -5],
                        opacity: [0.3, 0.6, 0.3],
                    }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                    <Music size={20} className="text-[#ef4444]/30" />
                </motion.div>
                
                <motion.div
                    className="absolute -bottom-2 -left-6"
                    animate={{
                        y: [5, -5, 5],
                        opacity: [0.2, 0.5, 0.2],
                    }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                >
                    <Sparkles size={16} className="text-[#ef4444]/20" />
                </motion.div>
            </div>

            {/* Text */}
            <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-3xl font-black mt-10 text-white/15 italic tracking-tighter"
            >
                THE ROOM IS SILENT
            </motion.p>

            {/* Instruction */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-6 flex flex-col items-center"
            >
                <p className="text-sm font-medium text-white/40 mb-4">
                    Paste a YouTube link above to start the party
                </p>

                {/* Animated Arrow */}
                <motion.div
                    animate={{
                        y: [-8, 0, -8],
                    }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                    }}
                    className="text-[#ef4444]/50"
                >
                    <ArrowUp size={24} />
                </motion.div>
            </motion.div>

            {/* Example */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mt-8 text-xs font-mono text-white/20 bg-white/5 px-4 py-2 rounded-lg"
            >
                Example: youtube.com/watch?v=...
            </motion.p>
        </motion.div>
    );
}
