import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { Player3D } from './Player3D';
import { Chair3D } from './Chair3D';

interface Player {
  id: number;
  name: string;
  seated: boolean;
  prize: number;
}

interface GameScene3DProps {
  players: Player[];
  rotationAngle: number;
  musicPlaying: boolean;
  gameOver: boolean;
}

export const GameScene3D = ({ players, rotationAngle, musicPlaying, gameOver }: GameScene3DProps) => {
  // Calculate player positions in 3D space - walking in a circle around chairs
  const getPlayerPosition = (index: number, rotation: number): [number, number, number] => {
    const totalPlayers = 5;
    const baseAngle = (index * 360) / totalPlayers;
    const currentAngle = musicPlaying ? (baseAngle + rotation) % 360 : baseAngle;
    const angleInRadians = (currentAngle * Math.PI) / 180;
    
    const radius = 2.5; // Closer to chairs for more realistic walking
    const x = radius * Math.cos(angleInRadians);
    const z = radius * Math.sin(angleInRadians);
    
    return [x, 0, z];
  };
  
  // Get chair positions - arranged in a triangle around the center
  const chairPositions: Array<[number, number, number]> = [
    [0, 0, 1.2],      // Front chair
    [-1.0, 0, -0.6],  // Back left chair
    [1.0, 0, -0.6],   // Back right chair
  ];
  
  // Calculate which chairs are occupied
  const seatedPlayers = players.filter(p => p.seated);
  const occupiedChairs = chairPositions.map((_, index) => index < seatedPlayers.length);
  
  return (
    <div className="w-full h-full">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[0, 6.5, 7]} fov={45} />
        <OrbitControls 
          enablePan={false}
          minDistance={5}
          maxDistance={14}
          maxPolarAngle={Math.PI / 2.25}
          enableDamping
          dampingFactor={0.06}
          target={[0, 1.0, 0]}
        />
        
        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight 
          position={[5, 10, 5]} 
          intensity={1} 
          castShadow 
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <pointLight position={[0, 5, 0]} intensity={0.5} color="#fbbf24" />
        
        {/* Center podium/stage */}
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <cylinderGeometry args={[2, 2, 0.1, 32]} />
          <meshStandardMaterial 
            color="#1e293b" 
            metalness={0.4}
            roughness={0.6}
          />
        </mesh>
        
        {/* Center podium border */}
        <mesh position={[0, 0.11, 0]}>
          <torusGeometry args={[2, 0.05, 16, 32]} />
          <meshStandardMaterial 
            color="#fbbf24"
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        
        {/* Walking path indicator */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.3, 2.7, 64]} />
          <meshStandardMaterial 
            color="#475569"
            transparent
            opacity={0.3}
          />
        </mesh>
        
        {/* Ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        
        {/* Chairs */}
        {chairPositions.map((pos, index) => (
          <Chair3D 
            key={`chair-${index}`}
            position={pos}
            rotation={Math.atan2(pos[2], pos[0]) + Math.PI}
            isOccupied={occupiedChairs[index]}
          />
        ))}
        
        {/* Players */}
        {players.map((player, index) => {
          let position: [number, number, number];
          let rotation: number;
          
          // Player colors - vibrant and distinct
          const playerColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
          const playerColor = playerColors[index % playerColors.length];
          
          if (gameOver && player.seated) {
            // Move seated players to chairs
            const seatedIndex = players
              .filter((p, i) => i <= index && p.seated)
              .length - 1;
            position = chairPositions[seatedIndex] || getPlayerPosition(index, rotationAngle);
            rotation = Math.atan2(position[2], position[0]) + Math.PI;
          } else {
            position = getPlayerPosition(index, rotationAngle);
            // Face forward in direction of movement
            const nextAngle = ((index * 360) / 5 + rotationAngle + 1) % 360;
            const nextAngleInRadians = (nextAngle * Math.PI) / 180;
            const nextX = 2.5 * Math.cos(nextAngleInRadians);
            const nextZ = 2.5 * Math.sin(nextAngleInRadians);
            rotation = Math.atan2(nextZ - position[2], nextX - position[0]);
          }
          
          return (
            <Player3D
              key={player.id}
              position={position}
              isWalking={musicPlaying && !gameOver}
              isSeated={gameOver && player.seated}
              isWinner={player.seated}
              rotation={rotation}
              playerColor={playerColor}
              playerId={index}
            />
          );
        })}
      </Canvas>
    </div>
  );
};
