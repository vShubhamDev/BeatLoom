"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RoomSetupModal } from "../../components/Onboarding";
import PremiumLoader from "../../components/ui/PremiumLoader";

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
        return <PremiumLoader fullScreen />;
    }

    return (
        <div className="fixed inset-0 bg-[#0a0a0c]">
            <RoomSetupModal 
                onComplete={(code) => {
                    setIsRejoining(true);
                    router.push("/room/" + code);
                }}
            />
        </div>
    );
}
