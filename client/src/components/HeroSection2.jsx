import React from "react";
import { CinematicHero } from "./ui/cinematic-landing-hero";

export default function HeroSection2() {
  return (
    <div className="overflow-x-hidden w-full min-h-screen">
      <CinematicHero
        brandName="BeatLoom"
        tagline1="Sync your sound,"
        tagline2="across every device."
        cardHeading="Multi-device audio sync, perfected."
        cardDescription={
          <>
            <span className="text-white font-semibold">BeatLoom</span> keeps music aligned across phones, tablets, laptops, and connected speakers. Join immersive rooms and experience zero-latency shared listening.
          </>
        }
        metricValue={30}
        metricLabel="ms Latency"
        ctaHeading="Start your session."
        ctaDescription="Create a room and invite your friends for a perfectly synchronized audio experience."
      />
    </div>
  );
}
