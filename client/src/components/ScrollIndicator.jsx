"use client";
import { useEffect, useState, useRef } from "react";

export default function ScrollIndicator() {
    const [scrollProgress, setScrollProgress] = useState(0);
    const [isLight, setIsLight] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            if (isDragging) return; // Don't update from scroll event while dragging

            const scrollTop = window.scrollY;
            const docHeight = document.body.scrollHeight - window.innerHeight;
            const scrollPercent = docHeight > 0 ? scrollTop / docHeight : 0;
            setScrollProgress(scrollPercent);

            detectTheme();
        };

        const detectTheme = () => {
            // Detect background color at the indicator's position
            // We use a point slightly inward from the right edge
            const element = document.elementFromPoint(window.innerWidth - 40, window.innerHeight / 2);

            if (!element) return;

            let currentElement = element;
            let bgColor = 'rgba(0, 0, 0, 0)';

            while (currentElement) {
                const style = window.getComputedStyle(currentElement);
                bgColor = style.backgroundColor;
                if (bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
                    break;
                }
                currentElement = currentElement.parentElement;
            }

            const match = bgColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (match) {
                const r = parseInt(match[1]);
                const g = parseInt(match[2]);
                const b = parseInt(match[3]);
                // Calculate brightness to determine if background is light or dark
                const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                setIsLight(brightness > 128);
            } else {
                // Default to dark if we can't determine
                setIsLight(false);
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleScroll, { passive: true });

        // Initial check
        setTimeout(handleScroll, 100);

        return () => {
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleScroll);
        };
    }, [isDragging]);

    // Handle dragging logic
    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e) => {
            if (!containerRef.current) return;

            const containerRect = containerRef.current.getBoundingClientRect();
            const containerTop = containerRect.top;
            const containerHeight = containerRect.height;

            // Calculate new progress based on mouse position relative to container
            // Subtract half the dot height (20px) to center it on the mouse
            let newY = e.clientY - containerTop - 20;

            // Constrain within bounds (0 to containerHeight - dotHeight)
            const maxTop = containerHeight - 40;
            newY = Math.max(0, Math.min(newY, maxTop));

            const newProgress = newY / maxTop;
            setScrollProgress(newProgress);

            // Scroll the page
            const docHeight = document.body.scrollHeight - window.innerHeight;
            window.scrollTo({
                top: newProgress * docHeight,
                behavior: 'auto' // Instant scroll while dragging
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            document.body.style.userSelect = ''; // Restore text selection
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const handleMouseDown = (e) => {
        e.preventDefault(); // Prevent text selection
        setIsDragging(true);
        document.body.style.userSelect = 'none'; // Prevent text selection while dragging
    };

    return (
        <div
            ref={containerRef}
            className="fixed right-4 md:right-10 top-1/2 -translate-y-1/2 h-[261.89px] flex-col items-center z-999 w-5 cursor-pointer hidden md:flex"
            onClick={(e) => {
                // Allow clicking anywhere on the line to jump to that position
                if (e.target === containerRef.current || e.target.classList.contains('w-px')) {
                    const containerRect = containerRef.current.getBoundingClientRect();
                    const clickY = e.clientY - containerRect.top;
                    const newProgress = Math.max(0, Math.min(clickY / containerRect.height, 1));

                    const docHeight = document.body.scrollHeight - window.innerHeight;
                    window.scrollTo({
                        top: newProgress * docHeight,
                        behavior: 'smooth'
                    });
                }
            }}
        >
            <div className={`w-[2px] h-full transition-colors duration-300 ${isLight ? 'bg-black/20' : 'bg-[#c93b2b]/20'}`}></div>
            <div
                onMouseDown={handleMouseDown}
                className={`absolute w-2 h-10 rounded-full transition-colors duration-300 cursor-grab active:cursor-grabbing ${isLight ? 'bg-[#1a1a1a]' : 'bg-[#c93b2b]'}`}
                style={{
                    top: `${scrollProgress * (261.89 - 40)}px`,
                    // Remove transition while dragging for immediate response
                    transition: isDragging ? 'none' : 'top 0.1s ease-out, background-color 0.3s',
                }}
            ></div>
        </div>
    );
}
