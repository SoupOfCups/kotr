export type GamePhase = 'Lobby' | 'Setup' | 'Game' | 'End';

export interface Player {
  id: string;
  name: string;
  submittedQuestions: string[];
  board: BingoSquare[];
  points: number;
  isReady?: boolean;
}

export interface BingoSquare {
  id: string;
  text: string;
  marked: boolean;
  isFreeSpace: boolean;
  
  // Custom square points
  basePoints?: number;

  // Bonus fields
  hasBonus: boolean;
  bonusText?: string;
  bonusPoints?: number;
  bonusAchieved?: boolean;
}

export interface GameState {
  roomId: string;
  phase: GamePhase;
  players: Player[];
  allCustomQuestions: string[];
}

export interface MasterBingoItem {
  text: string;
  bonusText?: string;
  bonusPoints?: number;
}
