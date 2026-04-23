import { ToastProvider } from "../context/ToastContext";
import Script from "next/script";
import "./globals.css";

export const metadata = {
  title: "BeatLoom | Multi-Device Audio Synchronization",
  description: "BeatLoom keeps music synchronized across phones, tablets, laptops, and speakers for seamless shared listening experiences.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="beforeInteractive"
        />
      </head>
      <body
        className="antialiased bg-black text-white relative"
        suppressHydrationWarning
      >
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
