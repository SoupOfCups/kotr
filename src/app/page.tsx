"use client";

import { useState, useEffect } from "react";
import { Righteous } from "next/font/google";
import { GamePhase, Player, BingoSquare } from "../lib/types";
import { generateBoard, calculateScore } from "../lib/gameLogic";
import { joinRoom, submitQuestions, updateGameState, listenToPlayers, listenToRoom, startGameInRoom } from "../lib/firebaseHelper";

const titleFont = Righteous({ weight: '400', subsets: ['latin'] });

export default function Home() {
  const [phase, setPhase] = useState<GamePhase>("Lobby");
  const [playerName, setPlayerName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [roomStatus, setRoomStatus] = useState("waiting");
  
  const [me, setMe] = useState<Player | null>(null);
  const [otherPlayers, setOtherPlayers] = useState<Player[]>([]);
  const [myQuestions, setMyQuestions] = useState<string[]>(["", "", "", "", ""]);
  
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list'); // Default to list view for mobile

  // Load from local storage on mount
  useEffect(() => {
    try {
      const savedMe = localStorage.getItem('rats_me');
      const savedRoomId = localStorage.getItem('rats_roomId');
      const savedPhase = localStorage.getItem('rats_phase');
      
      if (savedMe && savedRoomId && savedPhase) {
        const parsedMe = JSON.parse(savedMe);
        setMe(parsedMe);
        setRoomId(savedRoomId);
        setPhase(savedPhase as GamePhase);
        setPlayerName(parsedMe.name);
      }
    } catch (e) {
      console.error("Failed to parse local storage", e);
    }
  }, []);

  // Save to local storage when state changes
  useEffect(() => {
    if (me && roomId && phase && phase !== "Lobby") {
      localStorage.setItem('rats_me', JSON.stringify(me));
      localStorage.setItem('rats_roomId', roomId);
      localStorage.setItem('rats_phase', phase);
    }
  }, [me, roomId, phase]);

  const handleJoin = async () => {
    if (!playerName) return;
    const actualRoomId = roomId || "RATS";
    setRoomId(actualRoomId);
    
    await joinRoom(actualRoomId, playerName);
    
    setMe({
      id: playerName,
      name: playerName,
      points: 0,
      board: [],
      submittedQuestions: [],
      isReady: false
    });
    setPhase("Setup");
  };

  useEffect(() => {
    if (phase !== "Lobby" && roomId) {
      const unsubscribePlayers = listenToPlayers(roomId, (players) => {
        const others = players.filter(p => p.name !== playerName);
        setOtherPlayers(others);
      });

      const unsubscribeRoom = listenToRoom(roomId, (roomData) => {
        if (roomData && roomData.status) {
          setRoomStatus(roomData.status);
        }
      });

      return () => {
        unsubscribePlayers();
        unsubscribeRoom();
      };
    }
  }, [phase, roomId, playerName]);

  useEffect(() => {
    if (roomStatus === "playing" && phase === "Setup" && me) {
      const newBoard = generateBoard(me, otherPlayers);
      const updatedMe = { ...me, board: newBoard };
      setMe(updatedMe);
      updateGameState(roomId, playerName, 0, newBoard);
      setPhase("Game");
    }
  }, [roomStatus, phase, me, otherPlayers, roomId, playerName]);

  const handleSubmitQuestions = async () => {
    if (myQuestions.some(q => q.trim() === "")) {
      alert("Please fill out all 5 questions!");
      return;
    }
    
    const updatedMe = { ...me!, submittedQuestions: myQuestions, isReady: true };
    setMe(updatedMe);
    
    await submitQuestions(roomId, playerName, myQuestions);
  };

  const handleStartGame = async () => {
    if (otherPlayers.length === 0) {
      alert("Wait for at least 1 other player!");
      return;
    }
    const allReady = otherPlayers.every(p => p.isReady) && me?.isReady;
    if (!allReady) {
      if (!window.confirm("Not everyone has submitted questions yet. Start anyway?")) {
        return;
      }
    }
    await startGameInRoom(roomId);
  };

  const handleSquareClick = (index: number) => {
    if (!me || me.board[index].isFreeSpace) return;
    
    const newBoard = [...me.board];
    newBoard[index].marked = !newBoard[index].marked;
    
    const newPoints = calculateScore(newBoard);
    const updatedMe = { ...me, board: newBoard, points: newPoints };
    setMe(updatedMe);
    updateGameState(roomId, playerName, newPoints, newBoard);
  };

  const handleBonusClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation(); // Prevent marking the square when clicking the bonus
    if (!me || me.board[index].isFreeSpace) return;

    const newBoard = [...me.board];
    newBoard[index].bonusAchieved = !newBoard[index].bonusAchieved;
    if (newBoard[index].bonusAchieved) {
      newBoard[index].marked = true;
    }
    
    const newPoints = calculateScore(newBoard);
    const updatedMe = { ...me, board: newBoard, points: newPoints };
    setMe(updatedMe);
    updateGameState(roomId, playerName, newPoints, newBoard);
  };

  const handleLeaveGame = () => {
    if (window.confirm("Are you sure you want to leave this room? You can join a new one to start a new game!")) {
      localStorage.removeItem('rats_me');
      localStorage.removeItem('rats_roomId');
      localStorage.removeItem('rats_phase');
      window.location.reload();
    }
  };

  return (
    <main 
      className="min-h-screen text-slate-100 flex flex-col items-center p-4 sm:p-12 font-sans overflow-x-hidden relative"
      style={{
        backgroundImage: `url('/kotr/bg.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="absolute inset-0 bg-slate-950/80 z-0 pointer-events-none"></div>
      
      <div className="max-w-md w-full relative z-10">
        
        <div className="text-center mb-6">
          <h1 className={`${titleFont.className} text-6xl text-transparent bg-clip-text bg-gradient-to-b from-emerald-300 to-green-600 mb-2 tracking-wide drop-shadow-lg`}>
            Kings of the RATS
          </h1>
          <p className="text-slate-400 text-sm tracking-widest uppercase font-semibold">Rest Areas & Truck Stops</p>
        </div>

        {phase === "Lobby" && (
          <div className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700">
            <h2 className="text-2xl font-bold mb-4">Join Game</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Your Name</label>
                <input 
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="e.g. RoadTripKing"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Room Code (Optional)</label>
                <input 
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="e.g. XYZ123"
                />
              </div>
              <button 
                onClick={handleJoin}
                className="w-full bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg active:scale-95"
              >
                Join Room
              </button>
            </div>
          </div>
        )}

        {phase === "Setup" && (
          <div className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700">
            <h2 className="text-2xl font-bold mb-2">Your 5 Squares</h2>
            
            <p className="text-slate-400 text-sm mb-4">
              Enter 5 specific things you want everyone to find. These are worth <span className="text-orange-400 font-bold">5 points</span> when marked!
            </p>
            
            <div className="space-y-3 mb-6">
              {myQuestions.map((q, i) => (
                <div key={i}>
                  <label className="block text-xs text-slate-500 mb-1">Square {i + 1}</label>
                  <input 
                    type="text"
                    value={q}
                    disabled={me?.isReady}
                    onChange={(e) => {
                      const newQ = [...myQuestions];
                      newQ[i] = e.target.value;
                      setMyQuestions(newQ);
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                    placeholder={`e.g. Purple semi-truck`}
                  />
                </div>
              ))}
            </div>

            {!me?.isReady ? (
              <button 
                onClick={handleSubmitQuestions}
                className="w-full bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg active:scale-95"
              >
                Submit Questions
              </button>
            ) : (
              <div className="space-y-4">
                <p className="text-center text-emerald-400 font-bold">Questions submitted! Waiting for others in room "{roomId}"...</p>
                <div className="text-sm text-slate-300">
                  <p>Players in room: {otherPlayers.length + 1}</p>
                  <ul className="list-disc ml-5 mb-3 text-xs">
                    <li className="text-emerald-400">{playerName} (Ready)</li>
                    {otherPlayers.map(p => (
                      <li key={p.name} className={p.isReady ? "text-emerald-400" : "text-yellow-400"}>
                        {p.name} {p.isReady ? "(Ready)" : "(Writing...)"}
                      </li>
                    ))}
                  </ul>
                </div>
                <button 
                  onClick={handleStartGame}
                  className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg active:scale-95"
                >
                  {otherPlayers.length > 0 && otherPlayers.every(p => p.isReady) ? "Everyone Ready! Start Game" : "Force Start Game"}
                </button>
              </div>
            )}
          </div>
        )}

        {phase === "Game" && me && (
          <div className="flex flex-col items-center w-full">
            <div className="w-full flex justify-end mb-2">
              <button 
                onClick={handleLeaveGame}
                className="text-xs bg-rose-900/50 hover:bg-rose-800 text-rose-200 py-1.5 px-3 rounded-md border border-rose-700/50 transition-colors"
              >
                Leave Game / Play Again
              </button>
            </div>
            
            <div className="flex justify-between w-full mb-4 items-center bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-lg">
              <div className="flex-1 border-r border-slate-700 pr-4">
                <p className="text-sm text-slate-400">Player</p>
                <p className="font-bold text-lg">{me.name}</p>
                <p className="font-bold text-3xl text-emerald-400">{me.points} pts</p>
              </div>
              <div className="flex-1 pl-4 space-y-2">
                <p className="text-sm text-slate-400">Other Players</p>
                {otherPlayers.map(p => (
                  <div key={p.id} className="flex justify-between items-center text-sm">
                    <span className="truncate pr-2">{p.name}</span>
                    <span className="font-bold text-emerald-500">{p.points}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* POINTS LEGEND */}
            <div className="w-full bg-slate-800/50 p-3 rounded-xl border border-slate-700 mb-4 text-xs text-slate-300">
              <p className="font-bold text-slate-400 mb-1">Scoring Key:</p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                <span>Row / Col: <span className="text-emerald-400">+10</span></span>
                <span>Diagonal / Corners: <span className="text-emerald-400">+15</span></span>
                <span>Player Square: <span className="text-emerald-400">+5</span></span>
                <span>Blackout: <span className="text-emerald-400">+100</span></span>
              </div>
            </div>

            {/* VIEW TOGGLE */}
            <div className="flex bg-slate-800 rounded-lg p-1 w-full mb-4 shadow border border-slate-700">
              <button 
                onClick={() => setViewMode('list')}
                className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${viewMode === 'list' ? 'bg-orange-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                ☰ List View
              </button>
              <button 
                onClick={() => setViewMode('grid')}
                className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${viewMode === 'grid' ? 'bg-orange-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                ▦ Board View
              </button>
            </div>

            {viewMode === 'grid' && (
              <div className="w-full overflow-x-auto pb-4 custom-scrollbar">
                <div className="grid grid-cols-5 gap-1 min-w-[360px] aspect-square">
                  {me.board.map((sq, i) => (
                    <button
                      key={i}
                      onClick={() => handleSquareClick(i)}
                      className={`
                        relative rounded-lg p-1 text-[10px] sm:text-xs font-medium text-center shadow-md transition-all duration-200 
                        flex flex-col items-center justify-center break-words overflow-hidden leading-tight border-2
                        ${sq.isFreeSpace 
                          ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-slate-900 border-yellow-300' 
                          : sq.marked 
                            ? 'bg-rose-500 text-white border-rose-700 scale-[0.98] shadow-inner opacity-90' 
                            : 'bg-slate-700 text-slate-200 border-slate-600 hover:bg-slate-600 active:scale-95'
                        }
                      `}
                    >
                      <span className="z-10">{sq.text}</span>
                      
                      {/* Bonus Indicator */}
                      {sq.hasBonus && !sq.isFreeSpace && (
                        <div 
                          onClick={(e) => handleBonusClick(e, i)}
                          className={`
                            absolute top-0 right-0 z-20 rounded-bl-lg p-1 cursor-pointer transition-colors
                            ${sq.bonusAchieved ? 'bg-yellow-400 text-yellow-900' : 'bg-slate-800/80 text-yellow-400 hover:bg-slate-800'}
                          `}
                          title={sq.bonusText}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs text-slate-500 mt-2">Swipe horizontally to view full board on small screens.</p>
              </div>
            )}

            {viewMode === 'list' && (
              <div className="w-full space-y-3 pb-8">
                {me.board.map((sq, i) => {
                  if (sq.isFreeSpace) return null;
                  
                  return (
                    <div 
                      key={i} 
                      className={`
                        flex flex-col p-4 rounded-xl border-2 transition-all shadow-md
                        ${sq.marked ? 'bg-rose-900/30 border-rose-500/50' : 'bg-slate-800 border-slate-700'}
                      `}
                    >
                      <div className="flex items-start gap-4">
                        <button 
                          onClick={() => handleSquareClick(i)}
                          className={`
                            flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors mt-0.5
                            ${sq.marked ? 'bg-rose-500 border-rose-500 text-white' : 'border-slate-500 hover:border-slate-400'}
                          `}
                        >
                          {sq.marked && (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                        <div className="flex-1">
                          <p className={`font-semibold text-lg leading-snug ${sq.marked ? 'text-slate-300' : 'text-white'}`}>
                            {sq.text}
                          </p>
                          {sq.basePoints && (
                            <p className="text-xs font-bold text-orange-400 mt-1 uppercase tracking-wider">
                              Player Custom Square (+{sq.basePoints} pts)
                            </p>
                          )}
                        </div>
                      </div>

                      {sq.hasBonus && (
                        <div className={`mt-3 pt-3 border-t ${sq.marked ? 'border-rose-900/50' : 'border-slate-700'} flex items-start gap-3`}>
                          <button 
                            onClick={(e) => handleBonusClick(e, i)}
                            className={`
                              flex-shrink-0 flex items-center justify-center gap-1 px-2 py-1 rounded text-xs font-bold transition-colors
                              ${sq.bonusAchieved ? 'bg-yellow-400 text-yellow-900 shadow' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}
                            `}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            BONUS
                          </button>
                          <div className="flex-1">
                            <p className={`text-sm ${sq.bonusAchieved ? 'text-yellow-400 font-medium' : 'text-slate-400'}`}>
                              {sq.bonusText}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </main>
  );
}
