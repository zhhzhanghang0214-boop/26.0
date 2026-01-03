import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Wifi, ArrowRight } from 'lucide-react';

export const Guide: React.FC = () => {
  const navigate = useNavigate();

  const handleFinish = () => {
    // Use replace: true to prevent going back to the guide/scanner
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <NavBar title="配网引导" />
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4">请按照以下步骤连接网络</h2>
          
          <div className="space-y-6">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">1</div>
              <div>
                <h3 className="font-bold text-gray-900">开启设备</h3>
                <p className="text-gray-500 text-sm mt-1">确保花盆已接通电源并开机。</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">2</div>
              <div>
                <h3 className="font-bold text-gray-900">连接设备热点</h3>
                <p className="text-gray-500 text-sm mt-1">进入手机 Wi-Fi 设置，连接名称为 <span className="font-mono bg-gray-100 px-1 rounded text-gray-700">flowerpotXXXX</span> 的网络。</p>
                <div className="mt-2 text-blue-500"><Wifi className="w-5 h-5 inline mr-1" /> 设置 &gt; WLAN</div>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">3</div>
              <div>
                <h3 className="font-bold text-gray-900">配置网络</h3>
                <p className="text-gray-500 text-sm mt-1">打开浏览器，在地址栏输入 <span className="font-mono bg-gray-100 px-1 rounded text-gray-700">192.168.4.1</span> 进入配置页。</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">4</div>
              <div>
                <h3 className="font-bold text-gray-900">输入 Wi-Fi 信息</h3>
                <p className="text-gray-500 text-sm mt-1">输入家庭 Wi-Fi 名称和密码，点击确定。</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">5</div>
              <div>
                <h3 className="font-bold text-gray-900">返回此应用</h3>
                <p className="text-gray-500 text-sm mt-1">配置完成后，切回此应用查看设备状态。</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 bg-white border-t border-gray-100">
        <button 
          onClick={handleFinish}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          我已完成配置，进入主页
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
