import React from 'react';

interface NeonButtonProps {
  onClick?: () => void;
  active?: boolean;
  icon: React.ReactNode;
  colorClass?: string; // Default cyan
}

const NeonButton: React.FC<NeonButtonProps> = ({ onClick, active, icon, colorClass = 'cyan' }) => {
  
  const getGlow = () => {
    switch (colorClass) {
        case 'red': return 'shadow-[0_0_15px_rgba(239,68,68,0.7)] border-red-500 text-red-500 hover:bg-red-500/10';
        case 'green': return 'shadow-[0_0_15px_rgba(34,197,94,0.7)] border-green-500 text-green-500 hover:bg-green-500/10';
        default: return 'shadow-[0_0_15px_rgba(34,211,238,0.7)] border-cyan-400 text-cyan-400 hover:bg-cyan-400/10';
    }
  }

  const activeStyle = active ? 'bg-opacity-20 bg-white' : '';

  return (
    <button
      onClick={onClick}
      className={`
        w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-300 transform hover:scale-110
        ${getGlow()}
        ${activeStyle}
      `}
    >
      {icon}
    </button>
  );
};

export default NeonButton;