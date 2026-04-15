import React, { useEffect, useState } from 'react';
import QRCodeLib from 'qrcode';

export const FastQRCode = ({ url, isVisible, onGenerated }) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');

  useEffect(() => {
    if (isVisible && url) {
      QRCodeLib.toDataURL(
        url,
        {
          margin: 1,
          color: {
            dark: "#000000",
            light: "#ffffff00"
          },
          errorCorrectionLevel: "M",
          scale: 10,
        },
        (err, dataUrl) => {
          if (err) {
            console.error("QR Code generation failed:", err);
            return;
          }
          setQrCodeDataUrl(dataUrl);
          if (onGenerated) onGenerated(dataUrl);
        }
      );
    } else if (!isVisible) {
      setQrCodeDataUrl('');
    }
  }, [isVisible, url]);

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
