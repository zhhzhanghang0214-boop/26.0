
import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { getDevices, getJournals, saveJournal, deleteJournal } from '../services/storage';
import { FlowerPot, JournalEntry } from '../types';
import { Camera, Image as ImageIcon, Save, Tag, Calendar, Plus, X, Trash2, Pencil, ChevronLeft } from 'lucide-react';

export const Journal: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [device, setDevice] = useState<FlowerPot | null>(null);
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    
    // Form State
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [topic, setTopic] = useState('');
    const [content, setContent] = useState('');
    const [entryImage, setEntryImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const devices = getDevices();
        const current = devices.find(d => d.id === id);
        if (current) {
            setDevice(current);
            setEntries(getJournals(current.id));
        } else {
            navigate('/');
        }
    }, [id, navigate]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            // Compress logic
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              const MAX_SIZE = 600;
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
              setEntryImage(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.src = e.target?.result as string;
          };
          reader.readAsDataURL(file);
        }
    };

    const handleEdit = (entry: JournalEntry) => {
        setEditingId(entry.id);
        setTopic(entry.topic);
        setContent(entry.content);
        setEntryImage(entry.imageUrl || null);
        setIsFormOpen(true);
    };

    const handleDelete = (entryId: string) => {
        if (window.confirm("确定要删除这条日记吗？")) {
            deleteJournal(entryId);
            if (device) setEntries(getJournals(device.id));
        }
    };

    const handleSave = () => {
        if (!topic.trim()) {
            alert("请填写记录主题");
            return;
        }
        if (!device) return;

        const newEntry: JournalEntry = {
            id: editingId || Date.now().toString(),
            deviceId: device.id,
            date: new Date().toISOString().split('T')[0],
            topic: topic.trim(),
            content: content.trim(),
            imageUrl: entryImage || undefined,
            timestamp: editingId ? (entries.find(e => e.id === editingId)?.timestamp || Date.now()) : Date.now()
        };

        saveJournal(newEntry);
        setEntries(getJournals(device.id)); // Refresh list
        
        // Reset Form
        setEditingId(null);
        setTopic('');
        setContent('');
        setEntryImage(null);
        setIsFormOpen(false);
    };

    const handleCloseForm = () => {
        setEditingId(null);
        setTopic('');
        setContent('');
        setEntryImage(null);
        setIsFormOpen(false);
    }

    if (!device) return null;

    return (
        <div className="flex flex-col h-full bg-gray-50">
            {/* Custom NavBar with specific back navigation to Record Tab */}
            <div className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm h-14 flex items-center justify-center relative px-4">
                <button 
                  onClick={() => navigate('/?tab=record')} 
                  className="absolute left-4 p-1 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors"
                >
                  <ChevronLeft className="w-6 h-6 text-gray-600" />
                </button>
                <h1 className="text-lg font-bold text-gray-800 max-w-[60%] truncate text-center">{device.name} 的日记</h1>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* Add New Button (Visible when form is closed) */}
                {!isFormOpen && (
                    <button 
                        onClick={() => setIsFormOpen(true)}
                        className="w-full bg-white border-2 border-dashed border-green-300 text-green-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
                    >
                        <Plus className="w-5 h-5" />
                        添加新记录
                    </button>
                )}

                {/* New/Edit Entry Form */}
                {isFormOpen && (
                    <div className="bg-white rounded-2xl shadow-lg border border-green-100 p-4 animate-in slide-in-from-top-4 duration-300">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-gray-800">{editingId ? '编辑记录' : '新记录'}</h3>
                            <button onClick={handleCloseForm} className="text-gray-400 p-1"><X className="w-5 h-5"/></button>
                        </div>

                        <div className="space-y-4">
                            {/* Topic */}
                            <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                                <Tag className="w-5 h-5 text-green-500" />
                                <input 
                                    type="text" 
                                    placeholder="主题 (如: 施肥, 开花, 换盆...)"
                                    className="flex-1 outline-none font-medium text-gray-800 placeholder-gray-400"
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                />
                            </div>

                            {/* Content */}
                            <textarea 
                                placeholder="记录今天的植物动态..."
                                className="w-full h-24 bg-gray-50 rounded-xl p-3 outline-none text-sm resize-none"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                            />

                            {/* Image */}
                            <div className="flex items-start gap-4">
                                <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-20 h-20 bg-gray-100 rounded-xl flex items-center justify-center cursor-pointer border border-gray-200 active:bg-gray-200 overflow-hidden relative"
                                >
                                    {entryImage ? (
                                        <img src={entryImage} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <Camera className="w-6 h-6 text-gray-400" />
                                    )}
                                </div>
                                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                
                                <div className="flex-1 text-xs text-gray-400 pt-2">
                                    点击左侧图标拍照或上传图片，记录植物的瞬间状态。
                                </div>
                            </div>

                            <button 
                                onClick={handleSave}
                                className="w-full bg-green-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
                            >
                                <Save className="w-4 h-4" />
                                {editingId ? '更新记录' : '保存记录'}
                            </button>
                        </div>
                    </div>
                )}

                {/* List of Entries */}
                <div className="space-y-4 pt-2">
                    {entries.length === 0 && !isFormOpen && (
                        <div className="text-center text-gray-400 py-10">
                            暂无记录，快去添加第一条吧！
                        </div>
                    )}

                    {entries.map(entry => (
                        <div key={entry.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-2 relative group">
                             {/* Date Column */}
                             <div className="flex flex-col items-center justify-start min-w-[3.5rem] border-r border-gray-100 pr-3">
                                 <span className="text-2xl font-bold text-gray-800">{entry.date.split('-')[2]}</span>
                                 <span className="text-xs text-gray-500 font-medium">{entry.date.split('-')[1]}月</span>
                                 <span className="text-[10px] text-gray-400 mt-1">{entry.date.split('-')[0]}</span>
                             </div>

                             {/* Content Column - Flex 1 to take available space */}
                             <div className="flex-1 min-w-0">
                                 <div className="flex justify-between items-center mb-1">
                                     <h4 className="font-bold text-gray-800 text-lg truncate">{entry.topic}</h4>
                                     {entry.imageUrl && <ImageIcon className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />}
                                 </div>
                                 <p className="text-sm text-gray-600 mb-2 whitespace-pre-wrap break-words leading-relaxed">{entry.content}</p>
                                 
                                 {entry.imageUrl && (
                                     <div className="w-full h-40 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 mt-2">
                                         <img src={entry.imageUrl} alt={entry.topic} className="w-full h-full object-cover" />
                                     </div>
                                 )}
                             </div>

                             {/* Actions Column - Explicit fixed width flex column */}
                             <div className="flex flex-col gap-2 justify-start items-center pl-2 ml-1 border-l border-transparent">
                                <button 
                                    onClick={() => handleEdit(entry)}
                                    className="p-2 bg-blue-50 rounded-full text-blue-500 hover:bg-blue-100 active:scale-90 transition-all"
                                    title="编辑"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => handleDelete(entry.id)}
                                    className="p-2 bg-red-50 rounded-full text-red-500 hover:bg-red-100 active:scale-90 transition-all"
                                    title="删除"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                             </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
