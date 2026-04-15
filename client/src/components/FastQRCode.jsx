import React, { useEffect, useState } from 'react';
import QRCodeLib from 'qrcode';

export const FastQRCode = ({ url, isVisible, onGenerated }) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');

  useEffect(() => {
    if (isVisible && url) {
      const canvas = document.createElement('canvas');
      QRCodeLib.toCanvas(
        canvas,
        url,
        {
          margin: 2,
          color: {
            dark: "#000000",
            light: "#ffffff"
          },
          errorCorrectionLevel: "H", // High error correction to allow center logo
          width: 400,
        },
        (err) => {
          if (err) {
            console.error("QR Code generation failed:", err);
            return;
          }

          const ctx = canvas.getContext('2d');
          const size = canvas.width;

          // Draw a background for the logo text
          const logoWidth = size * 0.35;
          const logoHeight = size * 0.12;
          
          ctx.fillStyle = "#ffffff";
          ctx.shadowBlur = 10;
          ctx.shadowColor = "rgba(0,0,0,0.2)";
          ctx.fillRect((size - logoWidth) / 2, (size - logoHeight) / 2, logoWidth, logoHeight);
          
          // Draw "BeatLoom" text
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#000000";
          ctx.font = "bold 44px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("BeatLoom", size / 2, size / 2);

          const finalDataUrl = canvas.toDataURL();
          setQrCodeDataUrl(finalDataUrl);
          if (onGenerated) onGenerated(finalDataUrl);
        }
      );
    } else if (!isVisible) {
      setQrCodeDataUrl('');
    }
  }, [isVisible, url, onGenerated]);

  if (!isVisible) return null;

  return (
    <div className="flex justify-center items-center w-full max-w-[200px]">
      {qrCodeDataUrl ? (
        <img 
          src={qrCodeDataUrl} 
          alt="Room QR Code" 
          className="w-[200px] h-[200px]"
        />
      ) : (
        <div className="animate-pulse bg-gray-200 w-[200px] h-[200px] rounded" />
      )}
    </div>
  );
};
