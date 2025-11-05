import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Music, Users, Trophy, ArrowLeft, Play, Pause } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { GameScene3D } from "@/components/game/GameScene3D";

interface Player {
  id: number;
  name: string;
  seated: boolean;
  prize: number;
}

const MusicalChairs = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [players, setPlayers] = useState<Player[]>([
    { id: 1, name: "Player 1", seated: false, prize: 0 },
    { id: 2, name: "Player 2", seated: false, prize: 0 },
    { id: 3, name: "Player 3", seated: false, prize: 0 },
    { id: 4, name: "Player 4", seated: false, prize: 0 },
    { id: 5, name: "Player 5", seated: false, prize: 0 },
  ]);
  const [rotationAngle, setRotationAngle] = useState(0);

  useEffect(() => {
    // Create audio element for background music
    audioRef.current = new Audio("https://www.bensound.com/bensound-music/bensound-happyrock.mp3");
    audioRef.current.loop = true;
    audioRef.current.volume = 0.3;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Continuous smooth rotation animation when music is playing
  useEffect(() => {
    if (!musicPlaying) return;
    
    let animationFrameId: number;
    let lastTime = Date.now();
    
    const animate = () => {
      const currentTime = Date.now();
      const deltaTime = (currentTime - lastTime) / 1000; // Convert to seconds
      lastTime = currentTime;
      
      // Smooth rotation - 360 degrees every 8 seconds (45 degrees per second)
      setRotationAngle(prev => (prev + (45 * deltaTime)) % 360);
      
      animationFrameId = requestAnimationFrame(animate);
    };
    
    animationFrameId = requestAnimationFrame(animate);
    
    return () => cancelAnimationFrame(animationFrameId);
  }, [musicPlaying]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      }
    });
  }, [navigate]);

  const startGame = () => {
    setGameStarted(true);
    setMusicPlaying(true);
    
    // Play background music
    if (audioRef.current) {
      audioRef.current.play().catch(error => {
        console.error("Audio playback failed:", error);
      });
    }
    
    // Random time between 5-10 seconds for music to stop automatically
    const randomTime = Math.floor(Math.random() * 5000) + 5000;
    
    toast({
      title: "Game Started!",
      description: "Players are moving around the chairs!",
    });

    setTimeout(() => {
      stopMusic();
    }, randomTime);
  };

  const stopMusic = () => {
    setMusicPlaying(false);
    
    // Stop background music
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    
    // Calculate chair positions (same as in GameScene3D)
    const chairPositions: Array<[number, number, number]> = [
      [0, 0, 1.5],
      [-1.3, 0, -0.75],
      [1.3, 0, -0.75],
    ];
    
    // Calculate player positions at current rotation
    const getPlayerPosition = (index: number): [number, number, number] => {
      const totalPlayers = 5;
      const baseAngle = (index * 360) / totalPlayers;
      const currentAngle = (baseAngle + rotationAngle) % 360;
      const angleInRadians = (currentAngle * Math.PI) / 180;
      
      const radius = 3;
      const x = radius * Math.cos(angleInRadians);
      const z = radius * Math.sin(angleInRadians);
      
      return [x, 0, z];
    };
    
    // Calculate distances between each player and each chair
    const playerDistances = players.map((player, index) => {
      const playerPos = getPlayerPosition(index);
      const distances = chairPositions.map((chairPos, chairIndex) => {
        const dx = playerPos[0] - chairPos[0];
        const dz = playerPos[2] - chairPos[2];
        const distance = Math.sqrt(dx * dx + dz * dz);
        return { chairIndex, distance };
      });
      return { player, index, distances };
    });
    
    // Assign chairs to nearest players
    const assignedChairs = new Set<number>();
    const winners: number[] = [];
    
    // Sort all player-chair pairs by distance
    const allPairs: Array<{ playerIndex: number; chairIndex: number; distance: number }> = [];
    playerDistances.forEach(({ index: playerIndex, distances }) => {
      distances.forEach(({ chairIndex, distance }) => {
        allPairs.push({ playerIndex, chairIndex, distance });
      });
    });
    allPairs.sort((a, b) => a.distance - b.distance);
    
    // Assign each chair to the nearest available player
    for (const pair of allPairs) {
      if (assignedChairs.has(pair.chairIndex) || winners.includes(pair.playerIndex)) {
        continue;
      }
      assignedChairs.add(pair.chairIndex);
      winners.push(pair.playerIndex);
      if (winners.length === 3) break;
    }
    
    const updatedPlayers = players.map((player, index) => {
      if (winners.includes(index)) {
        return { ...player, seated: true, prize: 6 };
      } else {
        return { ...player, seated: false, prize: 5 };
      }
    });

    setPlayers(updatedPlayers);
    setGameOver(true);

    toast({
      title: "Music Stopped!",
      description: "Nearest players grabbed the chairs!",
    });
  };

  const resetGame = () => {
    setGameStarted(false);
    setMusicPlaying(false);
    setGameOver(false);
    setRotationAngle(0);
    setPlayers(players.map(p => ({ ...p, seated: false, prize: 0 })));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-blue-800 p-4 relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate("/dashboard")}
              variant="outline"
              size="icon"
              className="bg-white/10 border-white/20 hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4 text-white" />
            </Button>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg">
                Musical Chairs Village
              </h1>
              <p className="text-white/70 mt-1">5 Players • 3 Chairs • Automatic Mode</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Music className={`h-6 w-6 ${musicPlaying ? "animate-spin-slow text-yellow-400" : "text-white/50"}`} />
          </div>
        </div>

        {/* 3D Game Scene */}
        <div className="relative w-full aspect-[16/10] max-w-5xl mx-auto bg-gradient-to-br from-blue-950/50 to-purple-950/50 rounded-2xl border-4 border-white/20 shadow-2xl overflow-hidden">
          <GameScene3D 
            players={players}
            rotationAngle={rotationAngle}
            musicPlaying={musicPlaying}
            gameOver={gameOver}
          />
          
          {/* Player Info Overlay */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 flex-wrap justify-center max-w-full px-4">
            {players.map((player) => (
              <div 
                key={player.id}
                className="bg-black/70 backdrop-blur-sm rounded-lg px-3 py-1.5 border border-white/20"
              >
                <p className="text-white font-bold text-xs">{player.name}</p>
                {gameOver && (
                  <div className="flex items-center justify-center gap-1">
                    {player.seated && <Trophy className="h-3 w-3 text-yellow-400" />}
                    <span className={`font-bold text-xs ${
                      player.seated ? "text-yellow-400" : "text-red-300"
                    }`}>
                      {player.prize} RS
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Control Panel */}
        <div className="mt-8 max-w-2xl mx-auto">
          <Card className="border-2 border-white/20 bg-black/40 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white text-xl">
                <Music className={`h-6 w-6 ${musicPlaying ? "animate-spin-slow text-yellow-400" : "text-white"}`} />
                {!gameStarted && "Ready to Start"}
                {gameStarted && musicPlaying && "Music Playing - Auto Stop Soon..."}
                {gameStarted && !musicPlaying && "Round Complete!"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!gameStarted ? (
                <Button
                  onClick={startGame}
                  className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-bold text-lg py-6 shadow-lg hover:shadow-xl transition-all"
                >
                  <Play className="mr-2 h-5 w-5" />
                  Start Automatic Game
                </Button>
              ) : (
                <>
                  {musicPlaying ? (
                    <div className="space-y-3">
                      <div className="text-center text-white/80 animate-pulse text-sm">
                        🎵 Engine running... Music will stop automatically!
                      </div>
                      <Button
                        onClick={stopMusic}
                        variant="outline"
                        className="w-full border-yellow-400/50 bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-400 font-semibold text-lg py-6"
                      >
                        <Pause className="mr-2 h-5 w-5" />
                        Stop Music Now (Manual Override)
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={resetGame}
                      className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-black font-bold text-lg py-6 shadow-lg hover:shadow-xl transition-all"
                    >
                      Play Again
                    </Button>
                  )}
                </>
              )}

              {/* Results Summary */}
              {gameOver && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20">
                  <div className="p-3 rounded-lg bg-yellow-400/20 border border-yellow-400/30">
                    <div className="flex items-center gap-2 mb-1">
                      <Trophy className="h-5 w-5 text-yellow-400" />
                      <h3 className="font-bold text-white">Winners</h3>
                    </div>
                    <p className="text-2xl font-bold text-yellow-400">18 RS</p>
                    <p className="text-xs text-white/60">3 players × 6 RS</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/10 border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="h-5 w-5 text-white/70" />
                      <h3 className="font-bold text-white">Others</h3>
                    </div>
                    <p className="text-2xl font-bold text-white/70">10 RS</p>
                    <p className="text-xs text-white/60">2 players × 5 RS</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default MusicalChairs;
