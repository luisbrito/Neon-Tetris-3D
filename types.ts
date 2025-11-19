export enum TetrominoType {
  I = 'I',
  J = 'J',
  L = 'L',
  O = 'O',
  S = 'S',
  T = 'T',
  Z = 'Z',
}

export type TetrominoShape = number[][];

export interface Tetromino {
  type: TetrominoType;
  shape: TetrominoShape;
  color: string; // Tailwind class prefix or hex
  glowColor: string;
}

export type GridCell = {
  filled: boolean;
  color?: string;
  glowColor?: string;
  isGhost?: boolean;
  isClearing?: boolean; // New property for animation
};

export type Grid = GridCell[][];

export interface PlayerState {
  pos: { x: number; y: number };
  tetromino: Tetromino;
  collided: boolean;
}