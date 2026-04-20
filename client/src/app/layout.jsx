import { Toaster } from "react-hot-toast";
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
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#14120f",
              color: "#E8E3D9",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "12px",
              fontSize: "14px",
            },
            success: {
              iconTheme: {
                primary: "#1ed760",
                secondary: "#050505",
              },
            },
          }}
        />
        {children}
      </body>
    </html>
  );
}
