import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { saveDevice } from '../services/storage';
import { sendDeviceId } from '../services/api';
import { ScanLine, Camera } from 'lucide-react';

export const Scanner: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasPermission(true);
      } catch (err) {
        console.error("Camera error:", err);
        setHasPermission(false);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleSimulateScan = async () => {
    // In a real implementation with a library like jsQR, this would be triggered by the decoder.
    // For this prototype, we simulate a successful scan of a random ID.
    const mockId = `FP-${Math.floor(1000 + Math.random() * 9000)}`;
    
    // Save locally
    saveDevice(mockId);
    
    // Send to server
    await sendDeviceId(mockId);

    // Go to guide using replace to prevent back navigation
    navigate('/guide', { replace: true });
  };

  return (
    <div className="flex flex-col h-full bg-black">
      <NavBar title="扫描设备二维码" showBack />
      
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {hasPermission === false ? (
          <div className="text-white text-center p-6">
            <Camera className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p>无法访问摄像头，请检查权限。</p>
          </div>
        ) : (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="absolute inset-0 w-full h-full object-cover"
            />
            
            {/* Overlay */}
            <div className="absolute inset-0 border-[50px] border-black/50 z-10 box-border pointer-events-none"></div>
            <div className="absolute w-64 h-64 border-2 border-green-500 z-20 shadow-[0_0_20px_rgba(0,255,0,0.5)]">
              <div className="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse shadow-[0_0_10px_#4ade80]" />
            </div>
            
            <p className="absolute bottom-24 text-white z-30 font-medium text-sm bg-black/60 px-4 py-2 rounded-full">
              将二维码对准框内即可自动扫描
            </p>

            {/* Simulation Button for Prototype Usage */}
            <button 
              onClick={handleSimulateScan}
              className="absolute bottom-8 bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-full font-bold shadow-lg z-50 flex items-center gap-2 active:scale-95 transition-transform"
            >
              <ScanLine className="w-5 h-5" />
              模拟扫描成功
            </button>
          </>
        )}
      </div>
    </div>
  );
};