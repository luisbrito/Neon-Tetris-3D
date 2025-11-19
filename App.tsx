import React, { useEffect, useRef, useState } from 'react';
import { useGameLogic } from './hooks/useGameLogic';
import { GridCell, TetrominoType } from './types';
import NeonButton from './components/NeonButton';
import LevelIndicator from './components/LevelIndicator';
import { VolumeX, Volume2, HelpCircle, Pause, Play, Info, X } from 'lucide-react';
import { soundManager } from './utils/SoundManager';

// --- Sub-Components defined here for file constraint adherence ---

const Cell: React.FC<{ cell: GridCell }> = React.memo(({ cell }) => {
  if (!cell.filled) {
    return <div className="w-full h-full border-[0.5px] border-white/5 bg-transparent" />;
  }

  // Determine if we are in animation state
  const animationClass = cell.isClearing ? 'animate-flash' : 'animate-neon-pulse';

  return (
    <div
      className={`w-full h-full ${cell.color} relative border border-white/20 transition-all duration-200 ${animationClass}`}
      style={{
        boxShadow: cell.isClearing 
            ? '0 0 20px #fff' 
            : `inset 0 0 8px rgba(0,0,0,0.5), 0 0 10px ${cell.glowColor}`,
      }}
    >
      {/* Pseudo-3D Bevel effect (hidden during flash for pure brightness) */}
      {!cell.isClearing && (
        <>
            <div className="absolute top-0 left-0 w-full h-[2px] bg-white/40" />
            <div className="absolute top-0 left-0 w-[2px] h-full bg-white/40" />
            <div className="absolute bottom-0 right-0 w-full h-[2px] bg-black/40" />
            <div className="absolute bottom-0 right-0 w-[2px] h-full bg-black/40" />
        </>
      )}
    </div>
  );
});

const GridBoard: React.FC<{ grid: GridCell[][] }> = ({ grid }) => {
  return (
    <div 
        className="w-full h-full bg-black/80 backdrop-blur-sm border-2 border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]"
        style={{
            display: 'grid',
            gridTemplateRows: 'repeat(20, minmax(0, 1fr))',
            gridTemplateColumns: 'repeat(10, minmax(0, 1fr))'
        }}
    >
      {grid.map((row, y) =>
        row.map((cell, x) => <Cell key={`${y}-${x}`} cell={cell} />)
      )}
    </div>
  );
};

const DecorativeGrid: React.FC<{ skew: string; opacity?: string }> = ({ skew, opacity = 'opacity-20' }) => (
  <div className={`absolute inset-0 pointer-events-none ${opacity} ${skew}`}>
    <div className="w-full h-full grid grid-cols-10 grid-rows-[20] border border-cyan-500/30">
      {Array.from({ length: 200 }).map((_, i) => (
        <div key={i} className="border-[0.5px] border-cyan-500/30"></div>
      ))}
    </div>
  </div>
);

// --- Main App Component ---

const App: React.FC = () => {
  const {
    grid,
    score,
    rowsCleared,
    gameOver,
    isPaused,
    level,
    resetGame,
    movePlayer,
    dropPlayer,
    playerRotate,
    setDropTime,
    setIsPaused,
    baseGrid,
    toggleMute
  } = useGameLogic();

  const [isMuted, setIsMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Keyboard Controls
  const handleKeyDown = (e: KeyboardEvent) => {
    if(!hasInteracted) {
        setHasInteracted(true);
        soundManager.startMusic();
    }

    if (gameOver || isPaused) return;

    if (e.code === 'ArrowLeft') movePlayer(-1);
    if (e.code === 'ArrowRight') movePlayer(1);
    if (e.code === 'ArrowDown') dropPlayer();
    if (e.code === 'ArrowUp') playerRotate(baseGrid, 1);
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    // Prevent scrolling with arrows
    window.addEventListener("keydown", function(e) {
        if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code) > -1) {
            e.preventDefault();
        }
    }, false);
    
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Pause/Resume helpers
  const togglePause = () => {
    if (gameOver) return;
    if (isPaused) {
      setIsPaused(false);
      setDropTime(1000 / (level + 0.5) + 100);
    } else {
      setIsPaused(true);
      setDropTime(null);
    }
  };

  const handleMuteToggle = () => {
    const newVal = !isMuted;
    setIsMuted(newVal);
    toggleMute(newVal);
  };

  const handleInteraction = () => {
    if (!hasInteracted) {
        setHasInteracted(true);
        if (!isMuted) soundManager.startMusic();
    }
  };

  return (
    <div 
        className="w-full h-screen bg-[#050505] flex items-center justify-center text-white overflow-hidden relative selection:bg-none"
        onClick={handleInteraction}
        onKeyDown={() => handleInteraction()}
    >
      
      {/* Background Ambient Glow */}
      <div className="absolute top-[-20%] left-[-20%] w-[50vw] h-[50vw] bg-blue-900/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[50vw] h-[50vw] bg-purple-900/20 rounded-full blur-[100px] pointer-events-none" />

      <div className="flex flex-row items-center gap-8 relative z-10 scale-75 md:scale-100 lg:scale-110 transition-transform">
        
        {/* 3D Room Container */}
        <div className="relative w-[300px] h-[600px] md:w-[350px] md:h-[700px] perspective-container">
            
            {/* Perspective styles injected here for simplicity */}
            <style>{`
                .perspective-container {
                    perspective: 1200px;
                    transform-style: preserve-3d;
                }
                .room-corner {
                    position: relative;
                    width: 100%;
                    height: 100%;
                    transform-style: preserve-3d;
                    transform: rotateY(15deg) rotateX(5deg);
                }
                .wall-back {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    transform: translateZ(-100px);
                    backface-visibility: hidden;
                }
                .wall-left {
                    position: absolute;
                    width: 200px; /* Depth */
                    height: 100%;
                    left: -200px;
                    top: 0;
                    transform-origin: right center;
                    transform: rotateY(-90deg);
                    background: linear-gradient(to right, transparent, rgba(6,182,212,0.05));
                    border-right: 2px solid rgba(6,182,212,0.5);
                }
                .floor {
                    position: absolute;
                    width: 100%;
                    height: 200px; /* Depth */
                    bottom: -200px;
                    left: 0;
                    transform-origin: top center;
                    transform: rotateX(-90deg);
                    background: linear-gradient(to bottom, rgba(6,182,212,0.05), transparent);
                    border-top: 2px solid rgba(6,182,212,0.5);
                }
            `}</style>

            <div className="room-corner">
                {/* Left Wall (Decorative) */}
                <div className="wall-left">
                     <div className="w-full h-full grid grid-rows-[20] grid-cols-4 border-r border-cyan-500/30">
                        {Array.from({ length: 80 }).map((_, i) => (
                            <div key={i} className="border-[0.5px] border-cyan-500/10"></div>
                        ))}
                     </div>
                </div>

                {/* Floor (Decorative) */}
                <div className="floor">
                     <div className="w-full h-full grid grid-rows-4 grid-cols-[10] border-t border-cyan-500/30">
                        {Array.from({ length: 40 }).map((_, i) => (
                            <div key={i} className="border-[0.5px] border-cyan-500/10"></div>
                        ))}
                     </div>
                </div>

                {/* Back Wall - The Actual Game Board */}
                <div className="wall-back">
                    {/* Glowing Border Frame */}
                    <div className="absolute -inset-1 bg-blue-500/30 blur-md rounded-sm"></div>
                    <div className="relative w-full h-full border-2 border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)] bg-black">
                        <GridBoard grid={grid} />
                    </div>
                </div>
                
                {/* Overlay UI (Pause/Game Over) */}
                {gameOver && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50 transform translate-z-[50px] backdrop-blur-sm border-2 border-red-500/50 m-4 rounded-lg shadow-[0_0_30px_rgba(239,68,68,0.4)]">
                        <h2 className="text-4xl font-bold text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,1)] mb-4 font-orbitron">GAME OVER</h2>
                        <p className="text-xl text-white mb-6 font-orbitron">SCORE: {score}</p>
                        <button 
                            onClick={resetGame}
                            className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-full shadow-[0_0_15px_rgba(239,68,68,0.6)] transition-all transform hover:scale-105"
                        >
                            RETRY
                        </button>
                    </div>
                )}

                {isPaused && !gameOver && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-50 transform translate-z-[50px] backdrop-blur-sm">
                        <h2 className="text-4xl font-bold text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,1)] animate-pulse font-orbitron">PAUSED</h2>
                    </div>
                )}
                
                {!hasInteracted && !gameOver && !isPaused && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 z-50 transform translate-z-[50px] backdrop-blur-sm pointer-events-none">
                         <div className="text-sm text-cyan-400 animate-pulse font-orbitron bg-black/50 px-4 py-2 rounded border border-cyan-500/30">Click to Enable Audio</div>
                    </div>
                )}
            </div>
        </div>

        {/* Sidebar UI */}
        <div className="flex flex-col h-[700px] justify-between py-4">
            
            {/* Score Display */}
            <div className="bg-black/40 border border-cyan-500/30 p-4 rounded-lg shadow-[0_0_10px_rgba(6,182,212,0.2)] text-center w-32">
                <div className="text-xs text-cyan-400 uppercase tracking-widest mb-1">Score</div>
                <div className="text-xl font-bold text-white font-orbitron">{score}</div>
            </div>

            {/* Level Indicator (Vertical Bar) */}
            <div className="flex-grow flex items-center justify-center my-4">
                <LevelIndicator level={level} lines={rowsCleared} />
            </div>

            {/* Control Buttons */}
            <div className="flex flex-col gap-4 items-center">
                <NeonButton 
                    icon={isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />} 
                    onClick={handleMuteToggle}
                    colorClass="red"
                />
                <NeonButton 
                    icon={<HelpCircle size={20} />} 
                    onClick={() => { setIsPaused(true); setDropTime(null); setShowHelp(true); }}
                    colorClass="cyan"
                />
                <NeonButton 
                    icon={isPaused ? <Play size={20} /> : <Pause size={20} />} 
                    onClick={togglePause}
                    active={isPaused}
                    colorClass="cyan"
                />
                <NeonButton 
                    icon={<Info size={20} />} 
                    onClick={() => { setIsPaused(true); setDropTime(null); setShowInfo(true); }}
                    colorClass="cyan"
                />
            </div>
        </div>
      </div>

      {/* Modals */}
      {showHelp && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md">
            <div className="bg-gray-900 border border-cyan-500 p-8 rounded-xl max-w-md w-full shadow-[0_0_40px_rgba(6,182,212,0.3)] relative">
                <button onClick={() => { setShowHelp(false); if(!gameOver) togglePause(); }} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X /></button>
                <h2 className="text-2xl font-bold text-cyan-400 mb-4 font-orbitron text-center">HOW TO PLAY</h2>
                <ul className="space-y-3 text-gray-300 font-sans">
                    <li className="flex items-center gap-3"><span className="p-1 border border-white/20 rounded">←</span> <span className="p-1 border border-white/20 rounded">→</span> Move Left / Right</li>
                    <li className="flex items-center gap-3"><span className="p-1 border border-white/20 rounded">↑</span> Rotate Piece</li>
                    <li className="flex items-center gap-3"><span className="p-1 border border-white/20 rounded">↓</span> Soft Drop</li>
                    <li className="mt-4 text-sm text-gray-400 border-t border-gray-700 pt-4">Complete horizontal lines to clear them and score points. The game speeds up as you level up!</li>
                </ul>
            </div>
        </div>
      )}

      {showInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md">
            <div className="bg-gray-900 border border-cyan-500 p-8 rounded-xl max-w-md w-full shadow-[0_0_40px_rgba(6,182,212,0.3)] relative text-center">
                <button onClick={() => { setShowInfo(false); if(!gameOver) togglePause(); }} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X /></button>
                <h2 className="text-2xl font-bold text-cyan-400 mb-4 font-orbitron">NEON TETRIS 3D</h2>
                <p className="text-gray-300 mb-4">A React + Tailwind CSS experiment inspired by retro-futuristic aesthetics.</p>
                <div className="text-xs text-gray-500">Version 1.1.0 (Audio Update)</div>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
