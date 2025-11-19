import React from 'react';

interface LevelIndicatorProps {
  level: number;
  lines: number;
}

const LevelIndicator: React.FC<LevelIndicatorProps> = ({ level, lines }) => {
  // Progress within the current set of 10 lines
  const progress = (lines % 10) * 10; 

  return (
    <div className="flex flex-col items-center space-y-2">
      <div className="relative h-64 w-6 bg-gray-900 rounded-full border border-gray-700 overflow-hidden shadow-[0_0_10px_rgba(0,0,0,0.8)_inset]">
        {/* Gradient Background representing full capacity */}
        <div 
            className="absolute bottom-0 left-0 w-full transition-all duration-500 ease-out"
            style={{ 
                height: `${progress}%`,
                background: 'linear-gradient(to top, #22c55e, #ef4444)'
            }}
        />
        
        {/* Horizontal Markers */}
        {Array.from({ length: 10 }).map((_, i) => (
            <div 
                key={i} 
                className="absolute w-full h-[1px] bg-black/50 z-10"
                style={{ bottom: `${i * 10}%` }}
            />
        ))}
      </div>
      <div className="text-xs font-orbitron text-green-400 font-bold tracking-wider">
        LVL {level}
      </div>
    </div>
  );
};

export default LevelIndicator;