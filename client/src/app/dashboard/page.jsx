"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RoomSetupModal } from "../../components/Onboarding";
import PremiumLoader from "../../components/ui/PremiumLoader";

export default function DashboardRedirect() {
    const router = useRouter();

    const [isRejoining, setIsRejoining] = React.useState(true);

    React.useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            router.push("/login");
        } else {
            setIsRejoining(false);
        }
    }, [router]);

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
