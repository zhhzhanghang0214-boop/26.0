import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NavBarProps {
  title: string;
  showBack?: boolean;
}

export const NavBar: React.FC<NavBarProps> = ({ title, showBack = false }) => {
  const navigate = useNavigate();

  return (
    <div className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm h-14 flex items-center justify-center relative px-4">
      {showBack && (
        <button 
          onClick={() => navigate(-1)} 
          className="absolute left-4 p-1 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-gray-600" />
        </button>
      )}
      <h1 className="text-lg font-bold text-gray-800 max-w-[60%] truncate text-center">{title}</h1>
    </div>
  );
};