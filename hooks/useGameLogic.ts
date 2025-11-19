import { useState, useCallback, useEffect } from 'react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  createGrid,
  RANDOM_TETROMINO,
  TETROMINOES,
} from '../constants';
import { Grid, PlayerState, TetrominoType } from '../types';
import { useInterval } from './useInterval';
import { soundManager } from '../utils/SoundManager';

export const useGameLogic = () => {
  const [grid, setGrid] = useState<Grid>(createGrid());
  const [score, setScore] = useState(0);
  const [rowsCleared, setRowsCleared] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [dropTime, setDropTime] = useState<number | null>(null);
  const [level, setLevel] = useState(1);
  const [isClearing, setIsClearing] = useState(false); // Animation lock

  const [player, setPlayer] = useState<PlayerState>({
    pos: { x: BOARD_WIDTH / 2 - 2, y: 0 },
    tetromino: RANDOM_TETROMINO(),
    collided: false,
  });

  // Helper to check collision
  const checkCollision = useCallback((
    playerState: PlayerState,
    gridState: Grid,
    moveX: number,
    moveY: number
  ) => {
    for (let y = 0; y < playerState.tetromino.shape.length; y += 1) {
      for (let x = 0; x < playerState.tetromino.shape[y].length; x += 1) {
        // 1. Check if cell is part of tetromino
        if (playerState.tetromino.shape[y][x] !== 0) {
          // 2. Check bounds
          if (
            !gridState[y + playerState.pos.y + moveY] ||
            !gridState[y + playerState.pos.y + moveY][
              x + playerState.pos.x + moveX
            ] ||
            gridState[y + playerState.pos.y + moveY][
              x + playerState.pos.x + moveX
            ].filled
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }, []);

  const rotate = (matrix: number[][], dir: number) => {
    const rotatedGrid = matrix.map((_, index) =>
      matrix.map((col) => col[index])
    );
    if (dir > 0) return rotatedGrid.map((row) => row.reverse());
    return rotatedGrid.reverse();
  };

  const playerRotate = useCallback((gridState: Grid, dir: number) => {
    if (isClearing) return;
    setPlayer((prev) => {
        const clonedPlayer = JSON.parse(JSON.stringify(prev));
        clonedPlayer.tetromino.shape = rotate(clonedPlayer.tetromino.shape, dir);

        const pos = clonedPlayer.pos.x;
        let offset = 1;
        // Simple wall kick
        while (checkCollision(clonedPlayer, gridState, 0, 0)) {
            clonedPlayer.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > clonedPlayer.tetromino.shape[0].length) {
                // If wall kick fails, rotate back
                rotate(clonedPlayer.tetromino.shape, -dir);
                clonedPlayer.pos.x = pos;
                return prev;
            }
        }
        soundManager.playRotate();
        return clonedPlayer;
    });
  }, [isClearing, checkCollision]);

  const updateGrid = (prevGrid: Grid, currentPlayer: PlayerState) => {
    const newGrid = prevGrid.map((row) =>
      row.map((cell) => (cell.filled ? cell : { filled: false }))
    );

    currentPlayer.tetromino.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const targetY = y + currentPlayer.pos.y;
          const targetX = x + currentPlayer.pos.x;
          if (
             targetY >= 0 &&
             targetY < BOARD_HEIGHT &&
             targetX >= 0 &&
             targetX < BOARD_WIDTH
          ) {
             newGrid[targetY][targetX] = {
               filled: true,
               color: currentPlayer.tetromino.color,
               glowColor: currentPlayer.tetromino.glowColor,
               isGhost: false,
             };
          }
        }
      });
    });
    return newGrid;
  };

  const spawnNewPiece = useCallback(() => {
    setPlayer({
        pos: { x: BOARD_WIDTH / 2 - 2, y: 0 },
        tetromino: RANDOM_TETROMINO(),
        collided: false,
    });
  }, []);

  // Advanced sweep with animation handling
  const handleSweep = (newGrid: Grid) => {
    const rowsToSweep: number[] = [];
    newGrid.forEach((row, i) => {
        if (row.every(cell => cell.filled)) {
            rowsToSweep.push(i);
        }
    });

    if (rowsToSweep.length > 0) {
        // 1. Pause game loop
        setDropTime(null);
        setIsClearing(true);
        soundManager.playClear(rowsToSweep.length);

        // 2. Mark rows as clearing for visual effect
        const animatingGrid = newGrid.map((row, i) => 
            rowsToSweep.includes(i) 
                ? row.map(cell => ({ ...cell, isClearing: true })) 
                : row
        );
        setGrid(animatingGrid);

        // 3. Wait for animation then clear
        setTimeout(() => {
            const sweptGrid = newGrid.reduce((ack, row) => {
                if (row.every((cell) => cell.filled)) {
                    // IMPORTANT: Create fresh objects for the new row
                    ack.unshift(Array.from({ length: BOARD_WIDTH }, () => ({ filled: false })));
                    return ack;
                }
                ack.push(row);
                return ack;
            }, [] as Grid);
            
            setGrid(sweptGrid);
            
            // Scoring Logic (Nintendo System)
            const linePoints = [40, 100, 300, 1200];
            const points = linePoints[rowsToSweep.length - 1] * level;
            
            setScore((prev) => prev + points);
            setRowsCleared((prev) => {
                const newRows = prev + rowsToSweep.length;
                // Level up check
                const newLevel = Math.floor(newRows / 10) + 1;
                if (newLevel > level) {
                    setLevel(newLevel);
                }
                return newRows;
            });
            
            setIsClearing(false);
            // Restore speed
            setDropTime(Math.max(100, 1000 - (level - 1) * 100)); 
            spawnNewPiece();
        }, 400); // Sync with CSS animation duration
    } else {
        setGrid(newGrid);
        spawnNewPiece();
    }
  };

  const resetGame = useCallback(() => {
    setGrid(createGrid());
    setScore(0);
    setRowsCleared(0);
    setLevel(1);
    setGameOver(false);
    setDropTime(1000);
    setPlayer({
      pos: { x: BOARD_WIDTH / 2 - 2, y: 0 },
      tetromino: RANDOM_TETROMINO(),
      collided: false,
    });
    soundManager.stopMusic();
    soundManager.startMusic();
  }, []);

  const drop = useCallback(() => {
    if (isClearing) return;

    // Level speed scaling enforcement
    const speed = Math.max(100, 1000 - (level - 1) * 100); 
    
    // Ensure timer is running at correct speed (fixes bug where manual drop killed timer)
    if (dropTime !== speed) {
        setDropTime(speed);
    }

    if (!checkCollision(player, grid, 0, 1)) {
      setPlayer((prev) => ({
        ...prev,
        pos: { x: prev.pos.x, y: prev.pos.y + 1 },
      }));
    } else {
      // Collision happened
      soundManager.playDrop();

      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
        soundManager.playGameOver();
        return;
      }
      // Lock piece
      const newGrid = updateGrid(grid, player);
      handleSweep(newGrid);
    }
  }, [isClearing, level, dropTime, checkCollision, player, grid]);

  const movePlayer = useCallback((dir: number) => {
    if (isClearing) return;
    if (!checkCollision(player, grid, dir, 0)) {
      setPlayer((prev) => ({
        ...prev,
        pos: { x: prev.pos.x + dir, y: prev.pos.y },
      }));
      soundManager.playMove();
    }
  }, [isClearing, checkCollision, player, grid]);

  const dropPlayer = useCallback(() => {
    if (isClearing) return;
    // Do not stop the interval here; just perform the drop
    drop();
  }, [isClearing, drop]);

  // Game Loop
  useInterval(() => {
    if (!gameOver && !isPaused && !isClearing) {
      drop();
    }
  }, dropTime);

  // Initial Start
  useEffect(() => {
    resetGame();
    // Stop music on unmount
    return () => soundManager.stopMusic();
  }, [resetGame]);

  // Compute display grid
  const displayGrid = grid.map((row) => [...row]);
  if (!isClearing) { // Don't show ghost/player during clear animation
    player.tetromino.shape.forEach((row, y) => {
        row.forEach((value, x) => {
        if (value !== 0) {
            const targetY = y + player.pos.y;
            const targetX = x + player.pos.x;
            if (targetY >= 0 && targetY < BOARD_HEIGHT && targetX >= 0 && targetX < BOARD_WIDTH) {
                displayGrid[targetY][targetX] = {
                    filled: true,
                    color: player.tetromino.color,
                    glowColor: player.tetromino.glowColor,
                    isGhost: false
                }
            }
        }
        });
    });
  }

  return {
    grid: displayGrid,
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
    baseGrid: grid,
    toggleMute: (muted: boolean) => soundManager.setMute(muted),
  };
};