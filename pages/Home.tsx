import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { getDevices, updateDeviceStatus, addHistoryPoint } from '../services/storage';
import { FlowerPot } from '../types';
import { Plus, Battery, Droplets, Thermometer, CloudRain, Download, X, Sprout, BookOpen, ShoppingCart, Settings as SettingsIcon, Search } from 'lucide-react';
import { fetchDeviceData } from '../services/api';

type Tab = 'garden' | 'record' | 'shop' | 'settings';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Tab order definition for swipe logic
  const TAB_ORDER: Tab[] = ['garden', 'record', 'shop', 'settings'];
  
  const [activeTab, setActiveTab] = useState<Tab>('garden');
  const [devices, setDevices] = useState<FlowerPot[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Swipe state
  const touchStartRef = useRef<{x: number, y: number} | null>(null);
  const touchEndRef = useRef<{x: number, y: number} | null>(null);
  const isEdgeSwipeRef = useRef(false);

  // Initialize tab from URL param if present
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && TAB_ORDER.includes(tabParam as Tab)) {
        setActiveTab(tabParam as Tab);
    }
  }, [searchParams]);

  useEffect(() => {
    refreshData();
    
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [activeTab]); // Refresh when tab changes

  const refreshData = async () => {
    const localDevices = getDevices();
    setDevices(localDevices);
    
    if (activeTab === 'garden') {
        const updatedDevices = [...localDevices];
        let hasUpdates = false;

        for (let i = 0; i < updatedDevices.length; i++) {
          const device = updatedDevices[i];
          try {
            // Check if online before fetching, otherwise rely on local storage (which we already loaded)
            if (navigator.onLine) {
                const newData = await fetchDeviceData(device.id);
                const updatedDevice = { ...device, ...newData, lastUpdated: Date.now() };
                updatedDevices[i] = updatedDevice;
                
                // Update persistent storage
                updateDeviceStatus(device.id, newData);
                
                // CRITICAL: Save this data point to history for offline charting in Detail page
                // Note: We use soilMoisture as the primary history metric in this simplified flow
                addHistoryPoint(device.id, newData.soilMoisture); 
                
                hasUpdates = true;
            }
          } catch (e) {
            console.error("Offline or fetch failed", e);
          }
        }

        if (hasUpdates) {
          setDevices(updatedDevices);
        }
    }
  };

  const getStatus = (device: FlowerPot) => {
    const { battery, waterLevel, temperature } = device;
    if (waterLevel <= 20) return { text: '水量不足', className: 'text-red-600 bg-red-100 border-red-200' };
    if (battery <= 20) return { text: '电量不足', className: 'text-red-600 bg-red-100 border-red-200' };
    if (temperature < 8) return { text: '低温', className: 'text-blue-600 bg-blue-100 border-blue-200' };
    if (temperature >= 35) return { text: '高温', className: 'text-orange-600 bg-orange-100 border-orange-200' };
    return { text: '正常', className: 'text-green-700 bg-green-100 border-green-200' };
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstall(false);
    }
    setDeferredPrompt(null);
  };

  // --- Swipe Handlers ---
  const handleTouchStart = (e: React.TouchEvent) => {
    const startX = e.targetTouches[0].clientX;
    const startY = e.targetTouches[0].clientY;
    
    // Ignore swipes starting from the very edge (prevent conflict with browser nav)
    // Edge buffer: 30px
    if (startX < 30 || startX > window.innerWidth - 30) {
        isEdgeSwipeRef.current = true;
        touchStartRef.current = null;
        return;
    }

    isEdgeSwipeRef.current = false;
    touchStartRef.current = { x: startX, y: startY };
    touchEndRef.current = null; // Reset end ref
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isEdgeSwipeRef.current) return;
    touchEndRef.current = {
        x: e.targetTouches[0].clientX,
        y: e.targetTouches[0].clientY
    };
  };

  const handleTouchEnd = () => {
    if (isEdgeSwipeRef.current || !touchStartRef.current || !touchEndRef.current) return;
    
    const diffX = touchStartRef.current.x - touchEndRef.current.x;
    const diffY = touchStartRef.current.y - touchEndRef.current.y;

    // Check if it's more horizontal than vertical (ignore scrolling)
    if (Math.abs(diffY) > Math.abs(diffX)) {
        // Reset and return
        touchStartRef.current = null;
        touchEndRef.current = null;
        return;
    }

    const isLeftSwipe = diffX > 50; // Threshold 50px
    const isRightSwipe = diffX < -50;

    const currentIndex = TAB_ORDER.indexOf(activeTab);

    if (isLeftSwipe) {
        // Go to next tab if available
        if (currentIndex < TAB_ORDER.length - 1) {
            setActiveTab(TAB_ORDER[currentIndex + 1]);
        }
    }

    if (isRightSwipe) {
        // Go to prev tab if available
        if (currentIndex > 0) {
            setActiveTab(TAB_ORDER[currentIndex - 1]);
        }
    }

    // Reset
    touchStartRef.current = null;
    touchEndRef.current = null;
  };

  const preventSwipeStyle: React.CSSProperties = {
      overscrollBehaviorX: 'none',
      touchAction: 'pan-y'
  };

  // --- Sub-Components ---

  const GardenView = () => (
    <div className="p-4 pb-20 space-y-4 min-h-full">
      {devices.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
           <p className="mb-4">还没有添加花盆设备</p>
        </div>
      ) : (
        devices.map(device => {
          const status = getStatus(device);
          return (
            <div 
              key={device.id}
              className="rounded-2xl border border-gray-100 p-3 shadow-sm active:scale-[0.98] transition-all bg-white flex gap-4"
            >
              <button 
                onClick={(e) => {
                    e.stopPropagation();
                    setPreviewImage(device.imageUrl || "https://images.unsplash.com/photo-1459156212016-c812468e2115?auto=format&fit=crop&q=80&w=300&h=300");
                }}
                className="w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 border border-gray-100 relative group"
              >
                <img 
                  src={device.imageUrl || "https://images.unsplash.com/photo-1459156212016-c812468e2115?auto=format&fit=crop&q=80&w=200&h=200"} 
                  alt={device.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                     <Search className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                </div>
              </button>

              <div 
                  onClick={() => navigate(`/detail/${device.id}`)}
                  className="flex-1 min-w-0 flex flex-col justify-between py-0.5 cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-base text-gray-800 truncate pr-2">{device.name}</h3>
                  <span className={`flex-shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${status.className}`}>
                    {status.text}
                  </span>
                </div>
                
                <div className="grid grid-cols-4 gap-1 mt-2">
                  <div className="flex flex-col items-center">
                     <span className={`text-[10px] flex items-center gap-0.5 ${device.battery <= 20 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                       <Battery className="w-3 h-3" />
                     </span>
                     <span className="text-xs font-medium text-gray-700">{device.battery}%</span>
                  </div>
                  <div className="flex flex-col items-center">
                     <span className="text-[10px] flex items-center gap-0.5 text-gray-500">
                       <CloudRain className="w-3 h-3 text-amber-600" />
                     </span>
                     <span className="text-xs font-medium text-gray-700">{device.soilMoisture}%</span>
                  </div>
                  <div className="flex flex-col items-center">
                     <span className={`text-[10px] flex items-center gap-0.5 ${device.waterLevel <= 20 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                       <Droplets className="w-3 h-3 text-blue-500" />
                     </span>
                     <span className="text-xs font-medium text-gray-700">{device.waterLevel}%</span>
                  </div>
                  <div className="flex flex-col items-center">
                     <span className={`text-[10px] flex items-center gap-0.5 ${device.temperature >= 35 ? 'text-orange-500' : device.temperature < 8 ? 'text-blue-500' : 'text-gray-500'}`}>
                       <Thermometer className="w-3 h-3" />
                     </span>
                     <span className="text-xs font-medium text-gray-700">{device.temperature}°</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}

      <button 
        onClick={() => navigate('/scanner')}
        className="w-full mt-4 border-2 border-dashed border-gray-300 text-gray-400 font-bold py-4 rounded-2xl hover:bg-gray-50 hover:border-gray-400 hover:text-gray-500 flex items-center justify-center gap-2 active:scale-95 transition-all"
      >
        <Plus className="w-5 h-5" />
        添加新设备
      </button>
    </div>
  );

  const RecordView = () => (
      <div className="p-4 pb-20 space-y-4 min-h-full">
        <div className="bg-blue-50 p-4 rounded-xl mb-4 text-blue-800 text-sm">
            <p>选择一个花盆来记录它的生长动态、施肥或开花情况。</p>
        </div>
        {devices.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
               <p>还没有添加花盆设备</p>
            </div>
        ) : (
            devices.map(device => (
                <div 
                  key={device.id}
                  onClick={(e) => {
                      e.stopPropagation(); // Stop propagation to prevent triggering swipe accidentally
                      navigate(`/journal/${device.id}`);
                  }}
                  className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 cursor-pointer active:scale-[0.98] transition-all select-none"
                >
                     <div className="w-16 h-16 rounded-full bg-gray-100 overflow-hidden border-2 border-white shadow-sm flex-shrink-0">
                        <img src={device.imageUrl} alt={device.name} className="w-full h-full object-cover" />
                     </div>
                     <div className="flex-1">
                        <h3 className="font-bold text-gray-800 text-lg">{device.name}</h3>
                        <p className="text-sm text-gray-500">点击查看/添加成长日记</p>
                     </div>
                     <div className="bg-gray-50 p-2 rounded-full">
                         <BookOpen className="w-5 h-5 text-green-600" />
                     </div>
                </div>
            ))
        )}
      </div>
  );

  const DevelopingView = ({ title }: { title: string }) => (
      <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400 p-8 text-center min-h-full">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <SettingsIcon className="w-10 h-10 animate-spin-slow" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">{title}</h2>
          <p>此功能正在开发中，敬请期待！</p>
      </div>
  );

  return (
    <div 
        className="flex flex-col h-full bg-gray-50 relative" 
        style={preventSwipeStyle}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
    >
      <NavBar 
          title={
              activeTab === 'garden' ? "我的花园" : 
              activeTab === 'record' ? "手动记录" :
              activeTab === 'shop' ? "花盆商店" : "应用设置"
          } 
      />

      {/* PWA Install Banner */}
      {showInstall && activeTab === 'garden' && (
        <div className="bg-blue-600 text-white p-3 flex justify-between items-center px-4 shadow-md sticky top-0 z-40">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Download className="w-5 h-5" />
            <span>添加到桌面，使用更方便</span>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleInstallClick}
              className="bg-white text-blue-600 px-3 py-1 rounded-full text-xs font-bold"
            >
              安装
            </button>
            <button onClick={() => setShowInstall(false)}>
              <X className="w-5 h-5 text-blue-200" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
          {activeTab === 'garden' && <GardenView />}
          {activeTab === 'record' && <RecordView />}
          {activeTab === 'shop' && <DevelopingView title="购买花盆" />}
          {activeTab === 'settings' && <DevelopingView title="APP设置" />}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-gray-200 h-16 flex items-center justify-around pb-safe sticky bottom-0 z-50">
          <button 
            onClick={() => setActiveTab('garden')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'garden' ? 'text-green-600' : 'text-gray-400'}`}
          >
              <Sprout className={`w-6 h-6 transition-transform ${activeTab === 'garden' ? 'scale-110' : ''}`} />
              <span className="text-[10px] font-bold">我的花园</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('record')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'record' ? 'text-green-600' : 'text-gray-400'}`}
          >
              <BookOpen className={`w-6 h-6 transition-transform ${activeTab === 'record' ? 'scale-110' : ''}`} />
              <span className="text-[10px] font-bold">手动记录</span>
          </button>

          <button 
            onClick={() => setActiveTab('shop')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'shop' ? 'text-green-600' : 'text-gray-400'}`}
          >
              <ShoppingCart className={`w-6 h-6 transition-transform ${activeTab === 'shop' ? 'scale-110' : ''}`} />
              <span className="text-[10px] font-bold">购买花盆</span>
          </button>

          <button 
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'settings' ? 'text-green-600' : 'text-gray-400'}`}
          >
              <SettingsIcon className={`w-6 h-6 transition-transform ${activeTab === 'settings' ? 'scale-110' : ''}`} />
              <span className="text-[10px] font-bold">APP设置</span>
          </button>
      </div>

      {/* Full Screen Image Modal */}
      {previewImage && (
          <div 
            className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setPreviewImage(null)}
          >
              <button className="absolute top-4 right-4 text-white p-2 bg-white/20 rounded-full backdrop-blur-sm">
                  <X className="w-6 h-6" />
              </button>
              <img 
                  src={previewImage} 
                  alt="Full preview" 
                  className="max-w-full max-h-full object-contain rounded-md shadow-2xl"
                  onClick={(e) => e.stopPropagation()} 
              />
          </div>
      )}
    </div>
  );
};