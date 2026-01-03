import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { getDevices, getDeviceHistory } from '../services/storage';
import { FlowerPot, HistoryPoint } from '../types';
import { Battery, Droplets, Thermometer, CloudRain, Settings as SettingsIcon, List, Activity, Clock, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type TabType = 'battery' | 'water' | 'soil' | 'temp';
type StatusColor = 'green' | 'blue' | 'amber' | 'red' | 'cyan';

// Helper: Get color hex code for charts
const getColorHex = (colorName: StatusColor) => {
  if (colorName === 'green') return '#22c55e';
  if (colorName === 'blue') return '#2563eb';
  if (colorName === 'cyan') return '#06b6d4';
  if (colorName === 'amber') return '#d97706';
  if (colorName === 'red') return '#dc2626';
  return '#6b7280';
};

interface ModuleStatus {
  color: StatusColor;
  text: string;
  showStatusText: boolean;
  displayValue: string | number;
  displayUnit: string;
}

const getModuleStatus = (type: TabType, value: number): ModuleStatus => {
  let color: StatusColor = 'green';
  let text = '';
  let showStatusText = true;
  let displayValue: string | number = value;
  let displayUnit = '';

  switch (type) {
    case 'soil':
      // 土壤：移除右下角状态，因为干湿循环是正常的
      color = 'green';
      text = ''; 
      showStatusText = false;
      displayUnit = '%';
      break;

    case 'water':
      displayUnit = '%';
      if (value >= 31) {
        displayValue = '充足';
        displayUnit = '';
        showStatusText = false;
        color = 'green';
      } else if (value <= 10) {
        text = '请立即加水';
        color = 'red';
      } else if (value <= 20) {
        text = '水量不足';
        color = 'amber';
      } else {
        // 21-30: 数值显示，无特殊状态
        showStatusText = false;
        color = 'green';
      }
      break;

    case 'temp':
      displayUnit = '°C';
      if (value >= 40) {
        text = '温度过高';
        color = 'red';
      } else if (value >= 35) {
        text = '温度较高';
        color = 'amber';
      } else if (value >= 8) {
        text = '温度适宜';
        color = 'green';
      } else if (value >= 1) {
        text = '温度较低';
        color = 'cyan';
      } else {
        text = '温度过低';
        color = 'blue';
      }
      break;

    case 'battery':
      displayUnit = '%';
      if (value > 20) {
        text = '电量充足';
        color = 'green';
      } else if (value > 10) {
        text = '电量较低';
        color = 'amber';
      } else {
        text = '电量过低';
        color = 'red';
      }
      break;
  }

  return { color, text, showStatusText, displayValue, displayUnit };
};

export const Detail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [device, setDevice] = useState<FlowerPot | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('soil'); 
  const [viewMode, setViewMode] = useState<'chart' | 'list'>('chart');
  const [showAbout, setShowAbout] = useState(false);
  
  // Data States
  const [chartData, setChartData] = useState<any[]>([]);
  const [groupedHistory, setGroupedHistory] = useState<{date: string, items: HistoryPoint[]}[]>([]);

  useEffect(() => {
    const devices = getDevices();
    const current = devices.find(d => d.id === id);
    if (current) {
      setDevice(current);
      loadHistory(current.id);
    } else {
      navigate('/');
    }
  }, [id, activeTab]);

  const loadHistory = (deviceId: string) => {
    const rawHistory = getDeviceHistory(deviceId);
    
    // Chart Data (Last 10)
    const last10 = rawHistory.slice(-10);
    const formattedChartData = last10.map(point => {
        const d = new Date(point.timestamp);
        return {
            timestamp: point.timestamp,
            label: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`,
            value: point.value
        };
    });
    setChartData(formattedChartData);

    // List Data
    const reversedHistory = [...rawHistory].reverse();
    const groups: {[key: string]: HistoryPoint[]} = {};
    const dateKeys: string[] = [];

    reversedHistory.forEach(point => {
        const d = new Date(point.timestamp);
        const dateKey = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
        if (!groups[dateKey]) {
            groups[dateKey] = [];
            dateKeys.push(dateKey);
        }
        groups[dateKey].push(point);
    });

    const groupedArray = dateKeys.map(key => ({
        date: key,
        items: groups[key]
    }));
    
    setGroupedHistory(groupedArray);
  };

  if (!device) return null;

  // Calculate statuses
  const soilStatus = getModuleStatus('soil', device.soilMoisture);
  const waterStatus = getModuleStatus('water', device.waterLevel);
  const tempStatus = getModuleStatus('temp', device.temperature);
  const batteryStatus = getModuleStatus('battery', device.battery);

  const tabs = [
    { key: 'soil', label: '土壤湿度', icon: CloudRain, status: soilStatus },
    { key: 'water', label: '剩余水量', icon: Droplets, status: waterStatus },
    { key: 'temp', label: '环境温度', icon: Thermometer, status: tempStatus },
    { key: 'battery', label: '设备电量', icon: Battery, status: batteryStatus },
  ];

  const currentTab = tabs.find(t => t.key === activeTab)!;
  const chartColor = getColorHex(currentTab.status.color);
  
  // Hero Status Logic
  const allStatuses = [soilStatus, waterStatus, tempStatus, batteryStatus];
  const hasRed = allStatuses.some(s => s.color === 'red');
  const hasBlue = allStatuses.some(s => s.color === 'blue');
  const hasAmber = allStatuses.some(s => s.color === 'amber');
  const hasCyan = allStatuses.some(s => s.color === 'cyan');

  let heroStatus = { text: '状态正常', colorClass: 'bg-green-100 text-green-700', iconBg: 'bg-green-500' };
  let HeroIcon = CheckCircle2;

  if (hasRed) {
    heroStatus = { text: '需要处理', colorClass: 'bg-red-100 text-red-700', iconBg: 'bg-red-500' };
    HeroIcon = AlertCircle;
  } else if (hasBlue) {
    heroStatus = { text: '需要处理', colorClass: 'bg-blue-100 text-blue-700', iconBg: 'bg-blue-500' };
    HeroIcon = AlertCircle;
  } else if (hasAmber) {
    heroStatus = { text: '需要关注', colorClass: 'bg-amber-100 text-amber-700', iconBg: 'bg-amber-500' };
    HeroIcon = AlertCircle;
  } else if (hasCyan) {
    heroStatus = { text: '需要关注', colorClass: 'bg-cyan-100 text-cyan-700', iconBg: 'bg-cyan-500' };
    HeroIcon = AlertCircle;
  }

  // Format Device ID nicely
  const formattedId = device.id.replace(/(.{3})/g, '$1-').replace(/-$/, '').toUpperCase();

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* 1. Transparent Header for Image Background */}
      <div className="relative bg-white pb-8">
         <NavBar title="" showBack />
         
         {/* Hero Section */}
         <div className="px-6 flex items-center gap-5 mt-4">
            <div className="relative">
                <div className="w-24 h-24 rounded-full p-1 bg-white shadow-lg border border-gray-100">
                    <img 
                        src={device.imageUrl} 
                        alt={device.name} 
                        className="w-full h-full rounded-full object-cover"
                    />
                </div>
                <div className={`absolute bottom-1 right-1 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center ${heroStatus.iconBg}`}>
                    <HeroIcon className="w-4 h-4 text-white" />
                </div>
            </div>
            
            <div className="flex-1">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 leading-tight mb-1">{device.name}</h1>
                        <div className="flex items-center gap-1 text-gray-500 text-xs mb-3">
                            <Clock className="w-3 h-3" />
                            <span>刚刚更新</span>
                        </div>
                    </div>
                    <button 
                        onClick={() => setShowAbout(true)}
                        className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 active:scale-95 transition-all"
                    >
                        <Info className="w-5 h-5 text-gray-400" />
                    </button>
                </div>
                
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${heroStatus.colorClass}`}>
                    {heroStatus.text}
                </span>
            </div>
         </div>
      </div>

      {/* 2. Dashboard Grid */}
      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
        <div className="grid grid-cols-2 gap-3 mb-6">
            {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                const { status } = tab;
                
                let activeBorderClass = '';
                let iconBgClass = '';
                let textClass = '';
                
                // Style mapping based on status color
                switch(status.color) {
                    case 'amber': 
                        activeBorderClass = 'border-amber-500 ring-1 ring-amber-500 bg-amber-50/30';
                        iconBgClass = 'bg-amber-100 text-amber-600';
                        textClass = 'text-amber-700';
                        break;
                    case 'blue': 
                        activeBorderClass = 'border-blue-500 ring-1 ring-blue-500 bg-blue-50/30';
                        iconBgClass = 'bg-blue-100 text-blue-600';
                        textClass = 'text-blue-700';
                        break;
                    case 'red': 
                        activeBorderClass = 'border-red-500 ring-1 ring-red-500 bg-red-50/30';
                        iconBgClass = 'bg-red-100 text-red-600';
                        textClass = 'text-red-700';
                        break;
                    case 'cyan': 
                        activeBorderClass = 'border-cyan-500 ring-1 ring-cyan-500 bg-cyan-50/30';
                        iconBgClass = 'bg-cyan-100 text-cyan-600';
                        textClass = 'text-cyan-700';
                        break;
                    case 'green': 
                    default:
                        activeBorderClass = 'border-green-500 ring-1 ring-green-500 bg-green-50/30';
                        iconBgClass = 'bg-green-100 text-green-600';
                        textClass = 'text-green-700';
                        break;
                }

                return (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key as TabType)}
                        className={`
                            relative rounded-2xl p-4 text-left transition-all duration-300
                            flex flex-col justify-between h-32
                            ${isActive ? `shadow-md border ${activeBorderClass}` : 'bg-white shadow-sm border border-gray-100 hover:border-gray-300'}
                        `}
                    >
                        <div className="flex justify-between items-start w-full">
                            <div className={`p-2 rounded-xl ${iconBgClass}`}>
                                <tab.icon className="w-5 h-5" />
                            </div>
                            {/* Dot indicator for warnings */}
                            {(status.color === 'red' || status.color === 'amber' || status.color === 'blue') && (
                                <div className={`w-2 h-2 rounded-full animate-pulse ${status.color === 'red' ? 'bg-red-500' : status.color === 'blue' ? 'bg-blue-500' : 'bg-amber-500'}`} />
                            )}
                        </div>
                        
                        <div>
                            <div className="flex items-baseline gap-1">
                                <span className={`text-2xl font-bold ${isActive ? textClass : 'text-gray-800'}`}>
                                    {status.displayValue}
                                </span>
                                <span className="text-xs text-gray-400 font-medium">{status.displayUnit}</span>
                            </div>
                            <div className="flex justify-between items-center mt-1">
                                <span className="text-xs font-medium text-gray-500">{tab.label}</span>
                                {status.showStatusText && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md bg-white/50 border border-gray-100 font-bold ${
                                        status.color === 'red' ? 'text-red-500' : 
                                        status.color === 'amber' ? 'text-amber-500' : 
                                        status.color === 'blue' ? 'text-blue-500' : 
                                        status.color === 'cyan' ? 'text-cyan-500' : 'text-green-500'
                                    }`}>
                                        {status.text}
                                    </span>
                                )}
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>

        {/* 3. Detail Chart & List Section */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 min-h-[300px]">
            <div className="flex justify-between items-center mb-2">
                <div>
                    <h3 className="font-bold text-gray-800 text-base flex items-center gap-2">
                        {currentTab.label}记录
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {viewMode === 'chart' ? '最新10次采集趋势' : '详细历史数据'}
                    </p>
                </div>
                <button 
                    onClick={() => setViewMode(viewMode === 'chart' ? 'list' : 'chart')}
                    className="p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-gray-600"
                >
                    {viewMode === 'chart' ? <List className="w-4 h-4"/> : <Activity className="w-4 h-4"/>}
                </button>
            </div>

            <div className="h-64 w-full mt-4">
                {viewMode === 'chart' ? (
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                    <defs>
                        <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartColor} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis 
                        tick={{fontSize: 10, fill: '#9ca3af'}} 
                        stroke="#e5e7eb" 
                        axisLine={false} 
                        tickLine={false} 
                        dy={10}
                        interval="preserveStartEnd"
                        dataKey="label"
                    />
                    <YAxis 
                        tick={{fontSize: 10, fill: '#9ca3af'}} 
                        stroke="#e5e7eb" 
                        axisLine={false} 
                        tickLine={false} 
                        domain={[0, 100]} 
                        hide
                    />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: '12px', padding: '8px 12px' }}
                        cursor={{ stroke: chartColor, strokeWidth: 1, strokeDasharray: '4 4' }}
                    />
                    <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke={chartColor} 
                        strokeWidth={3} 
                        fillOpacity={1} 
                        fill="url(#colorGradient)" 
                        isAnimationActive={false}
                    />
                    </AreaChart>
                </ResponsiveContainer>
                ) : (
                <div className="h-full overflow-y-auto pr-1 custom-scrollbar">
                    {groupedHistory.length === 0 ? (
                        <div className="text-center text-gray-400 py-10 text-xs">暂无历史记录</div>
                    ) : (
                        <div className="space-y-6">
                            {groupedHistory.map((group, idx) => (
                                <div key={idx}>
                                    <div className="sticky top-0 bg-white/95 backdrop-blur-sm py-2 z-10 border-b border-gray-50 mb-2">
                                        <h4 className="text-sm font-bold text-gray-800">{group.date}</h4>
                                    </div>
                                    <div className="space-y-3">
                                        {group.items.map((point, pIdx) => {
                                            const d = new Date(point.timestamp);
                                            const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
                                            return (
                                                <div key={pIdx} className="flex justify-between items-center text-sm px-2">
                                                    <span className="font-mono text-gray-500">{timeStr}</span>
                                                    <span className="font-bold font-mono text-gray-800">{point.value} {currentTab.status.displayUnit}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                )}
            </div>
        </div>
      </div>

      <div className="p-4 bg-white border-t border-gray-100">
        <button
          onClick={() => navigate(`/settings/${id}`)}
          className="w-full bg-green-100 hover:bg-green-200 text-green-700 font-bold py-4 rounded-2xl shadow-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <SettingsIcon className="w-5 h-5" />
          设置花盆参数
        </button>
      </div>

      {/* About Modal */}
      {showAbout && (
          <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-200">
              <div className="bg-white rounded-3xl w-full max-w-sm p-6 relative shadow-2xl">
                  <button 
                    onClick={() => setShowAbout(false)}
                    className="absolute top-4 right-4 p-1 bg-gray-100 rounded-full text-gray-500"
                  >
                      <X className="w-5 h-5" />
                  </button>
                  
                  <h3 className="text-xl font-bold text-gray-800 mb-6">关于设备</h3>
                  
                  <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-gray-50 pb-2">
                          <span className="text-gray-500 text-sm">设备型号</span>
                          <span className="font-bold text-gray-800">YWZS-S2 PRO</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-gray-50 pb-2">
                          <span className="text-gray-500 text-sm">设备ID</span>
                          <span className="font-mono text-gray-800 text-sm">{formattedId}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-gray-50 pb-2">
                          <span className="text-gray-500 text-sm">激活时间</span>
                          <span className="font-medium text-gray-800 text-sm">2024-05-20</span>
                      </div>
                      <div className="flex justify-between items-center">
                          <span className="text-gray-500 text-sm">保修期限</span>
                          <span className="font-medium text-green-600 text-sm">2026-05-20 (在保)</span>
                      </div>
                  </div>

                  <div className="mt-8 text-center">
                      <p className="text-xs text-gray-300">Firmware v2.1.0</p>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};