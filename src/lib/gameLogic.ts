import { BingoSquare, Player, MasterBingoItem } from './types';
import { MASTER_BINGO_LIST } from './constants';

function shuffle<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

export function generateBoard(player: Player, otherPlayers: Player[]): BingoSquare[] {
  let otherQuestions: string[] = [];
  otherPlayers.forEach(p => {
    otherQuestions = otherQuestions.concat(p.submittedQuestions || []);
  });
  
  // Cap at 10 from other players to keep a good mix
  const chosenOtherQuestions = shuffle(otherQuestions).slice(0, 10);

  const customSquares: Partial<BingoSquare>[] = chosenOtherQuestions.map(q => ({ 
    text: q,
    hasBonus: false,
    basePoints: 5 // Custom player-submitted squares are worth 5 base points when marked!
  }));

  const neededMasterSquares = 24 - customSquares.length;
  const shuffledMaster = shuffle(MASTER_BINGO_LIST).slice(0, neededMasterSquares);

  const masterSquares: Partial<BingoSquare>[] = shuffledMaster.map(item => ({
    text: item.text,
    hasBonus: true,
    bonusText: item.bonusText,
    bonusPoints: item.bonusPoints
  }));

  const allSquares = shuffle([...masterSquares, ...customSquares]);

  const board: BingoSquare[] = [];
  
  let squareIndex = 0;
  for (let i = 0; i < 25; i++) {
    if (i === 12) {
      board.push({ 
        id: 'free', 
        text: 'FREE SPACE', 
        marked: true, 
        isFreeSpace: true,
        hasBonus: false 
      });
    } else {
      const item = allSquares[squareIndex];
      board.push({
        id: `sq-${squareIndex}`,
        text: item.text!,
        marked: false,
        isFreeSpace: false,
        basePoints: item.basePoints,
        hasBonus: item.hasBonus || false,
        bonusText: item.bonusText,
        bonusPoints: item.bonusPoints,
        bonusAchieved: false
      });
      squareIndex++;
    }
  }

  return board;
}

export function calculateScore(board: BingoSquare[]): number {
  let score = 0;
  
  const isMarked = (r: number, c: number) => board[r * 5 + c]?.marked;

  // Rows (10 pts)
  for (let r = 0; r < 5; r++) {
    if ([0,1,2,3,4].every(c => isMarked(r, c))) score += 10;
  }

  // Columns (10 pts)
  for (let c = 0; c < 5; c++) {
    if ([0,1,2,3,4].every(r => isMarked(r, c))) score += 10;
  }

  // Diagonals (15 pts each)
  if ([0,1,2,3,4].every(i => isMarked(i, i))) score += 15;
  if ([0,1,2,3,4].every(i => isMarked(i, 4 - i))) score += 15;

  // Four Corners (15 pts)
  if (isMarked(0,0) && isMarked(0,4) && isMarked(4,0) && isMarked(4,4)) {
    score += 15;
  }

  // Blackout (100 pts)
  if (board.every(sq => sq.marked)) {
    score += 100;
  }

  // Square specific points
  board.forEach(sq => {
    // Custom squares give basePoints (e.g. 5) just for marking them
    if (sq.marked && sq.basePoints && !sq.isFreeSpace) {
      score += sq.basePoints;
    }
    
    // Bonus Points
    if (sq.hasBonus && sq.bonusAchieved && sq.bonusPoints) {
      score += sq.bonusPoints;
    }
  });

  return score;
}
