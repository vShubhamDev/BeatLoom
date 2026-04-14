"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RoomSetupModal } from "../../components/Onboarding";

export default function DashboardRedirect() {
    const router = useRouter();

    // Antigravity: Showing RoomSetupModal every time as requested
    const [isRejoining, setIsRejoining] = React.useState(false);

    // Effect removed to ensure Join/Create room UI appears every time
    /*
    React.useEffect(() => {
        const lastSession = localStorage.getItem("sessionId");
        if (lastSession) {
            router.push("/room/" + lastSession);
        } else {
            setIsRejoining(false);
        }
    }, [router]);
    */

    if (isRejoining) {
        return <div className="fixed inset-0 bg-[#0a0a0c] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-[#1ed760]/20 border-t-[#1ed760] rounded-full animate-spin" />
        </div>;
    }

    return (
        <div className="fixed inset-0 bg-[#0a0a0c]">
            <RoomSetupModal 
                onComplete={(code) => {
                    const hasSeenTutorial = localStorage.getItem("hasSeenTutorial");
                    if (!hasSeenTutorial) {
                        setTimeout(() => window.dispatchEvent(new CustomEvent("beatloom:startTutorial")), 800);
                    }
                    router.push("/room/" + code);
                }}
            />
        </div>
    );
}
