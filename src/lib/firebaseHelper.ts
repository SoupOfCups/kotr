import { db } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  onSnapshot, 
  query, 
  updateDoc 
} from 'firebase/firestore';
import { Player } from './types';

// Join a room (or create it implicitly)
export const joinRoom = async (roomId: string, playerName: string) => {
  const playerRef = doc(db, 'rooms', roomId, 'players', playerName);
  await setDoc(playerRef, {
    id: playerName,
    name: playerName,
    points: 0,
    board: [],
    submittedQuestions: [],
    isReady: false
  });
};

// Submit questions
export const submitQuestions = async (roomId: string, playerName: string, questions: string[]) => {
  const playerRef = doc(db, 'rooms', roomId, 'players', playerName);
  await updateDoc(playerRef, {
    submittedQuestions: questions,
    isReady: true
  });
};

// Update points and board
export const updateGameState = async (roomId: string, playerName: string, points: number, board: any[]) => {
  const playerRef = doc(db, 'rooms', roomId, 'players', playerName);
  await updateDoc(playerRef, {
    points,
    board
  });
};

// Listen to all players in a room
export const listenToPlayers = (roomId: string, callback: (players: Player[]) => void) => {
  const q = collection(db, 'rooms', roomId, 'players');
  return onSnapshot(q, (snapshot) => {
    const players: Player[] = [];
    snapshot.forEach((doc) => {
      players.push(doc.data() as Player);
    });
    callback(players);
  });
};

// Listen to room status
export const listenToRoom = (roomId: string, callback: (data: any) => void) => {
  const roomRef = doc(db, 'rooms', roomId);
  return onSnapshot(roomRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data());
    } else {
      // Create room doc if it doesn't exist
      setDoc(roomRef, { status: 'waiting' });
    }
  });
};

export const startGameInRoom = async (roomId: string) => {
  const roomRef = doc(db, 'rooms', roomId);
  await updateDoc(roomRef, { status: 'playing' });
};
