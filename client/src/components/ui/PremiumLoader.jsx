"use client";

import React from "react";
import { motion } from "framer-motion";

/**
 * @param {Object} props
 * @param {string} [props.className] - Container className
 * @param {string} [props.size] - Size of the spinner (small, medium, large)
 * @param {boolean} [props.fullScreen] - Whether to show as a full screen overlay
 */
export default function PremiumLoader({ className = "", size = "medium", fullScreen = false }) {
    const sizeMap = {
        small: { container: "w-8 h-8", inner: "w-4 h-4" },
        medium: { container: "w-16 h-16", inner: "w-8 h-8" },
        large: { container: "w-24 h-24", inner: "w-12 h-12" },
    };

    const currentSize = sizeMap[size] || sizeMap.medium;

    const content = (
        <div className={`relative ${currentSize.container} ${className}`}>
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className={`absolute inset-0 rounded-full border-t-2 border-r-2 border-[#22c55e]`}
            />
            <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className={`${currentSize.inner} rounded-full bg-[#22c55e]/20`}
                />
            </div>
        </div>
    );

    if (fullScreen) {
        return (
            <div className="fixed inset-0 bg-[#030303] flex items-center justify-center z-[9999]">
                {content}
            </div>
        );
    }

    return content;
}
