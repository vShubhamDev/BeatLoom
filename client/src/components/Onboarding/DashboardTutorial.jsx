"use client";

import React, { useCallback, useSyncExternalStore } from "react";
import { Joyride } from "react-joyride";

// Storage keys
const STORAGE_KEY_TUTORIAL = "hasSeenTutorial";

// Use useSyncExternalStore to safely check hydration
const emptySubscribe = () => () => {};
const useIsClient = () => {
    return useSyncExternalStore(
        emptySubscribe,
        () => true,  // Client value
        () => false  // Server value
    );
};

// Custom tooltip component for BeatLoom styling
const CustomTooltip = ({
    continuous,
    index,
    step,
    backProps,
    closeProps,
    primaryProps,
    skipProps,
    tooltipProps,
    isLastStep,
}) => {
    return (
        <div
            {...tooltipProps}
            className="bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-2xl max-w-sm overflow-hidden"
        >
            {/* Header with step indicator */}
            <div className="px-5 pt-5 pb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                        <div
                            key={i}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                i === index
                                    ? "w-6 bg-[#22c55e]"
                                    : i < index
                                    ? "w-3 bg-[#22c55e]/50"
                                    : "w-3 bg-white/20"
                            }`}
                        />
                    ))}
                </div>
                <span className="text-white/40 text-xs font-medium">
                    {index + 1} of 5
                </span>
            </div>

            {/* Content */}
            <div className="px-5 py-4">
                {step.title && (
                    <h4 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
                        {step.icon && <span>{step.icon}</span>}
                        {step.title}
                    </h4>
                )}
                <div className="text-white/70 text-sm leading-relaxed">
                    {step.content}
                </div>
            </div>

            {/* Footer */}
            <div className="px-5 pb-5 flex items-center justify-between">
                <button
                    {...skipProps}
                    className="text-white/40 hover:text-white/60 text-sm transition-colors"
                >
                    Skip Tutorial
                </button>
                <div className="flex items-center gap-2">
                    {index > 0 && (
                        <button
                            {...backProps}
                            className="px-4 py-2 text-white/60 hover:text-white text-sm font-medium transition-colors"
                        >
                            Back
                        </button>
                    )}
                    <button
                        {...primaryProps}
                        className="px-5 py-2 bg-[#22c55e] hover:bg-[#22c55e]/90 text-black font-bold text-sm rounded-lg transition-all"
                    >
                        {isLastStep ? "Let's Go!" : "Next"}
                    </button>
                </div>
            </div>
        </div>
    );
};

// Tutorial steps configuration
const tutorialSteps = [
    {
        target: "body",
        content: (
            <p>
                Let&apos;s show you around BeatLoom in 30 seconds. You&apos;ll learn how to
                sync music across all your devices!
            </p>
        ),
        title: "Welcome to BeatLoom!",
        icon: "ðŸ‘‹",
        placement: "center",
        disableBeacon: true,
    },
    {
        target: '[data-tutorial="room-code"]',
        content: (
            <p>
                This is your <strong className="text-[#22c55e]">room code</strong>. 
                Share it with friends to sync music across all devices in real-time. 
                Anyone with this code can join your listening session!
            </p>
        ),
        title: "Your Room Code",
        icon: "ðŸ”—",
        placement: "right",
        disableBeacon: true,
        spotlightClicks: true,
    },
    {
        target: '[data-tutorial="share-options"]',
        content: (
            <p>
                Use the <strong className="text-[#22c55e]">QR code</strong> for quick 
                mobile pairing, or copy the <strong className="text-[#22c55e]">share link</strong> to 
                send to friends. It&apos;s that easy to start a listening party!
            </p>
        ),
        title: "Sharing Options",
        icon: "ðŸ“²",
        placement: "right",
        disableBeacon: true,
    },
    {
        target: '[data-tutorial="youtube-input"]',
        content: (
            <div>
                <p className="mb-3">
                    Paste any <strong className="text-[#22c55e]">YouTube link</strong> here 
                    to add songs to your synchronized queue. Everyone in the room will 
                    hear it at the exact same moment!
                </p>
                <p className="text-white/50 text-xs font-mono bg-white/5 p-2 rounded-lg">
                    Try: youtube.com/watch?v=dQw4w9WgXcQ
                </p>
            </div>
        ),
        title: "Add Music",
        icon: "ðŸŽµ",
        placement: "bottom",
        disableBeacon: true,
    },
    {
        target: "body",
        content: (
            <p>
                You're fully equipped! Add music, invite friends, and enjoy perfectly 
                synchronized audio everywhere.
            </p>
        ),
        title: "Now You're Ready to Go!",
        icon: "ðŸš€",
        placement: "center",
        disableBeacon: true,
    }
];

export default function DashboardTutorial({ 
    run: runProp = false, 
    onComplete
}) {
    const isClient = useIsClient();

    // Handle Joyride callback
    const handleCallback = useCallback((data) => {
        const { status } = data;

        // Handle completion or skip
        if (status === "finished" || status === "skipped") {
            localStorage.setItem(STORAGE_KEY_TUTORIAL, "true");
            if (onComplete) {
                onComplete(status === "finished");
            }
        }
    }, [onComplete]);

    // Don't render on server (avoids SSR mismatch)
    if (!isClient) return null;

    return (
        <Joyride
            steps={tutorialSteps}
            run={runProp}
            continuous
            showSkipButton
            showProgress={false}
            disableOverlayClose
            disableCloseOnEsc={false}
            scrollToFirstStep
            spotlightClicks={false}
            callback={handleCallback}
            tooltipComponent={CustomTooltip}
            floaterProps={{
                disableAnimation: false,
            }}
            styles={{
                options: {
                    arrowColor: "#1e1e1e",
                    backgroundColor: "#1e1e1e",
                    overlayColor: "rgba(0, 0, 0, 0.85)",
                    primaryColor: "#22c55e",
                    textColor: "#ffffff",
                    spotlightShadow: "0 0 40px rgba(30, 215, 96, 0.3)",
                    zIndex: 1000,
                },
                overlay: {
                    backgroundColor: "rgba(0, 0, 0, 0.85)",
                },
            }}
        />
    );
}

// Export function to manually trigger tutorial
export const startTutorial = () => {
    localStorage.removeItem(STORAGE_KEY_TUTORIAL);
    window.dispatchEvent(new CustomEvent("beatloom:startTutorial"));
};

// Export storage key for external use
export { STORAGE_KEY_TUTORIAL };
