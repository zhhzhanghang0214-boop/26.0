import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { sendSettings } from '../services/api';
import { PotSettings } from '../types';
import { DEFAULT_SETTINGS } from '../constants';
import { Save, Loader2, Edit3, Camera } from 'lucide-react';
import { getDevices, updateDeviceName, updateDeviceImage } from '../services/storage';

export const Settings: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Settings State
  const [name, setName] = useState('');
  const [currentImage, setCurrentImage] = useState('');
  const [startHum, setStartHum] = useState(DEFAULT_SETTINGS.startHumidity);
  const [stopHum, setStopHum] = useState(DEFAULT_SETTINGS.stopHumidity);
  const [autoStop, setAutoStop] = useState(DEFAULT_SETTINGS.autoStop);
  const [waterAmount, setWaterAmount] = useState(DEFAULT_SETTINGS.waterAmount);
  const [ledEnabled, setLedEnabled] = useState(DEFAULT_SETTINGS.ledEnabled);

  // Load existing settings and data
  useEffect(() => {
    if (id) {
       const devices = getDevices();
       const current = devices.find(d => d.id === id);
       if (current) {
         setName(current.name);
         setCurrentImage(current.imageUrl || '');
       }
    }
  }, [id]);

  // Image Handler
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Resize image to max 400x400 to save storage
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          setCurrentImage(compressedDataUrl);
          if (id) {
            updateDeviceImage(id, compressedDataUrl);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Logic Handlers
  const handleStartChange = (val: number) => {
    setStartHum(val);
    if (!autoStop && val > stopHum) {
      if (val > stopHum) setStartHum(stopHum);
    }
  };

  const handleStopChange = (val: number) => {
    if (autoStop) return;
    setStopHum(val);
    if (val < startHum) setStopHum(startHum);
  };

  const handleAutoStopToggle = (newVal: boolean) => {
    setAutoStop(newVal);
    if (!newVal) {
      setStopHum(81);
      if (startHum > 81) {
        setStartHum(81);
      }
    }
  };

  const handleSave = async () => {
    if (!id) return;
    if (!name.trim()) {
      alert("请输入花盆名称");
      return;
    }
    setLoading(true);

    // Save Name locally
    updateDeviceName(id, name);

    // Save Settings
    const settings: PotSettings = {
      startHumidity: startHum,
      stopHumidity: stopHum,
      autoStop,
      waterAmount,
      ledEnabled
    };

    const success = await sendSettings(id, settings);
    setLoading(false);
    
    if (success) {
      alert("设置保存成功！");
      navigate(-1);
    } else {
      alert("保存失败，请重试。");
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <NavBar title="参数设置" showBack />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        
        {/* Name and Image Settings */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-6">
           {/* Image Upload */}
           <div className="flex flex-col items-center">
             <div className="relative w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-2 border-white shadow-md mb-3">
                {currentImage ? (
                  <img src={currentImage} alt="Device" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <Camera className="w-8 h-8" />
                  </div>
                )}
             </div>
             <input 
               type="file" 
               accept="image/*" 
               ref={fileInputRef} 
               className="hidden" 
               onChange={handleImageUpload}
             />
             <button 
               onClick={() => fileInputRef.current?.click()}
               className="text-sm font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-full active:scale-95 transition-transform"
             >
               更换照片
             </button>
           </div>

           {/* Name Input */}
           <div>
             <label className="block text-sm font-bold text-gray-700 mb-2">花盆名称</label>
             <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 focus-within:ring-2 focus-within:ring-green-500 focus-within:border-transparent transition-all">
               <Edit3 className="w-5 h-5 text-gray-400" />
               <input 
                 type="text" 
                 value={name}
                 onChange={(e) => setName(e.target.value)}
                 className="bg-transparent w-full outline-none text-gray-800 font-medium"
                 placeholder="给植物起个名字..."
               />
             </div>
           </div>
        </div>

        {/* Irrigation Logic */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="font-bold text-gray-800 text-lg border-b pb-2">浇灌策略</h3>
          
          {/* Start Humidity */}
          <div className="py-2">
            <div className="flex justify-between mb-4">
              <label className="text-base font-medium text-gray-700">启动浇灌湿度</label>
              <span className="font-bold text-xl text-green-600">{startHum}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="80" 
              value={startHum}
              onChange={(e) => handleStartChange(parseInt(e.target.value))}
              className="w-full h-4 bg-gray-200 rounded-full appearance-none cursor-pointer accent-green-600 touch-none text-green-600"
            />
            {!autoStop && <p className="text-xs text-gray-400 mt-2">需小于等于停止湿度</p>}
          </div>

          {/* Auto Stop Switch - Moved to Middle */}
          <div className="flex justify-between items-center py-2 border-t border-b border-gray-50 my-2">
            <div>
              <label className="font-medium text-gray-700 block">自动停止浇灌</label>
              <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
                {autoStop ? "由智能算法控制停止，无需设定停止阈值。" : "需手动设定停止浇灌的湿度阈值。"}
              </p>
            </div>
            <button 
              onClick={() => handleAutoStopToggle(!autoStop)}
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 flex-shrink-0 ${autoStop ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${autoStop ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Stop Humidity */}
          <div className={`py-2 ${autoStop ? "opacity-50 pointer-events-none" : ""}`}>
            <div className="flex justify-between mb-4">
              <label className="text-base font-medium text-gray-700">停止浇灌湿度</label>
              <span className="font-bold text-xl text-blue-600">{stopHum}%</span>
            </div>
            <input 
              type="range" 
              min="10" 
              max="95" 
              value={stopHum}
              onChange={(e) => handleStopChange(parseInt(e.target.value))}
              className={`w-full h-4 rounded-full appearance-none cursor-pointer touch-none ${autoStop ? 'bg-gray-200 text-gray-400' : 'bg-blue-100 accent-blue-600 text-blue-600'}`}
              disabled={autoStop}
            />
            {!autoStop && <p className="text-xs text-gray-400 mt-2">需大于等于启动湿度</p>}
          </div>
        </div>

        {/* Other Settings */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="font-bold text-gray-800 text-lg border-b pb-2">其他设置</h3>
          
          {/* Water Amount */}
          <div className="py-2">
            <div className="flex justify-between mb-4">
              <label className="text-base font-medium text-gray-700">单次出水量</label>
              <span className="font-bold text-xl text-cyan-600">{waterAmount} ml</span>
            </div>
            <input 
              type="range" 
              min="5" 
              max="20" 
              step="1"
              value={waterAmount}
              onChange={(e) => setWaterAmount(parseInt(e.target.value))}
              className="w-full h-4 bg-gray-200 rounded-full appearance-none cursor-pointer accent-cyan-600 touch-none text-cyan-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>5ml</span>
              <span>20ml</span>
            </div>
          </div>

          {/* LED Toggle */}
          <div className="flex justify-between items-center py-2">
            <label className="font-medium text-gray-700">设备指示灯</label>
            <button 
              onClick={() => setLedEnabled(!ledEnabled)}
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${ledEnabled ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${ledEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

        </div>
      </div>

      <div className="p-4 bg-white border-t border-gray-100">
        <button 
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-70 disabled:scale-100"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          {loading ? '正在保存...' : '保存设置'}
        </button>
      </div>
    </div>
  );
};